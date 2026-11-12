<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { GitFork, Tag, BookOpen, Save, X, RefreshCw, Info, Search, Loader2 } from '@lucide/vue';

import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AsyncMultiSelect, { type AsyncMultiSelectOption } from '@/components/ui/async-select/AsyncMultiSelect.vue';
import BulkResultDialog from '@/components/ui/BulkResultDialog.vue';

import { useSchoolCategoriesListQuery, useCategoriesByMajorQuery } from '@/hooks/School/Categories/category.queries';
import { useBulkMapMajorCategoriesMutation, useMapMajorCategoriesMutation } from '@/hooks/School/Categories/category.mutations';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { confirmThen } from '@/lib/confirm';
import type { BulkResult } from '@/types/api';
import type { Category } from '@/types/School/Categories/category';
import type { Major, MajorFilters } from '@/types/School/Majors/major';
import { useAuthStore } from '@/stores/auth';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();
const canReadMajors = computed(() => authStore.hasPermission('classes:read'));

const { data: categoriesData, isLoading: isLoadingCategories } = useSchoolCategoriesListQuery();
const majorSearch = ref('');
const majorFilters = computed<MajorFilters>(() => ({ per_page: 20, search: majorSearch.value || undefined }));
const { data: majorsData, isFetching: isFetchingMajors } = canReadMajors.value ? useSchoolMajorsListQuery(undefined, majorFilters) : { data: ref(undefined), isFetching: ref(false) };

const allCategories = computed(() => {
  const data = categoriesData.value?.data;
  return Array.isArray(data) ? data : (data?.data || []);
});
const majorOptions = computed(() => {
  const data = majorsData.value?.data;
  const arr = Array.isArray(data) ? data : (data?.data || []);
  return arr.map((major: Major) => ({
    label: `${major.code} - ${major.name}`,
    value: major.id,
  }));
});




const schema = computed(() =>
  z.object({
    major_ids: z.array(z.number()).min(1, t('schoolAcademic.categories.mapMajors.validation.majorRequired')),
    category_ids: z.array(z.number()).min(1, t('schoolAcademic.categories.mapMajors.validation.categoryMin')),
  })
);

const { handleSubmit, errors, setFieldValue, values } = useForm({
  validationSchema: schema,
  initialValues: {
    major_ids: [] as number[],
    category_ids: [] as number[],
  },
});

const pickedMajors = ref<AsyncMultiSelectOption[]>([]);
watch(pickedMajors, (list) => setFieldValue('major_ids', list.map((major) => major.value)));

const selectedMajorRef = computed(() => (pickedMajors.value.length === 1 ? String(pickedMajors.value[0].value) : null));
const { data: mappedCategoriesData, isFetching: isFetchingMapped } = useCategoriesByMajorQuery(selectedMajorRef);

watch(mappedCategoriesData, (newData) => {
  if (newData?.data?.data) {
    const mappedIds = newData.data.data.map((cat: Category) => cat.id);
    setFieldValue('category_ids', mappedIds);
  } else {
    setFieldValue('category_ids', []);
  }
}, { immediate: true });

const inPageSearch = ref('');


const displayedCategories = computed(() => {
  if (!inPageSearch.value.trim()) return allCategories.value;
  const q = inPageSearch.value.toLowerCase();
  return allCategories.value.filter(
    (cat: Category) =>
      cat.name.toLowerCase().includes(q) ||
      (cat.description && cat.description.toLowerCase().includes(q))
  );
});

const handleToggleCategory = (catId: number) => {
  const current = values.category_ids || [];
  const next = current.includes(catId) 
    ? current.filter(id => id !== catId) 
    : [...current, catId];
  setFieldValue('category_ids', next);
};

const handleSelectAll = () => {
  const allIds = allCategories.value.map((cat: Category) => cat.id);
  setFieldValue('category_ids', allIds);
};

const handleClearAll = () => {
  setFieldValue('category_ids', []);
};

const mapMajorMutation = useMapMajorCategoriesMutation();
const bulkMapMutation = useBulkMapMajorCategoriesMutation();
const isSaving = computed(() => mapMajorMutation.isPending.value || bulkMapMutation.isPending.value);

const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);
const goToCategories = () => router.push({ name: 'school.categories' });

const onSubmit = handleSubmit(async (formValues) => {
  if (formValues.major_ids.length === 1) {
    try {
      await mapMajorMutation.mutateAsync({
        majorId: formValues.major_ids[0],
        payload: { category_ids: formValues.category_ids },
      });
      goToCategories();
    } catch (error) {
    }
    return;
  }

  confirmThen({
    title: t('schoolAcademic.categories.mapMajors.bulkConfirm.title'),
    message: t('schoolAcademic.categories.mapMajors.bulkConfirm.message', { count: formValues.major_ids.length }),
  }, () => bulkMapMutation.mutate(
    { major_ids: formValues.major_ids, category_ids: formValues.category_ids },
    {
      onSuccess: (res) => {
        if (res.data.skipped.length === 0) {
          goToCategories();
          return;
        }
        bulkResult.value = res.data;
        showResult.value = true;
      },
    },
  ));
});
</script>

<template>
  <div class="space-y-6 w-full animate-in fade-in duration-200">
    <SubpageHeader
      :title="t('schoolAcademic.categories.mapMajors.title')"
      :subtitle="t('schoolAcademic.categories.mapMajors.subtitle')"
      back-url="/dashboard/school/categories"
      :icon="GitFork"
    />

    <div class="bg-teal-internity/5 border border-teal-internity/20 rounded-lg p-4 flex items-start gap-3">
      <Info :size="18" class="text-teal-internity mt-0.5 shrink-0" />
      <div class="text-xs text-navy-internity leading-relaxed">
        <span class="font-bold">{{ t('schoolAcademic.categories.mapMajors.guideLabel') }}</span> {{ t('schoolAcademic.categories.mapMajors.guideText') }}
      </div>
    </div>

    <div v-if="!canReadMajors" class="bg-white border border-slate-200 rounded-lg p-4 text-sm text-slate-600">
      {{ t('schoolAcademic.categories.mapMajors.noPermission') }}
    </div>

    <div v-else class="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6">
      <form novalidate @submit.prevent="onSubmit" class="space-y-6">
        <div class="space-y-2 w-full max-w-xl">
          <label class="text-xs font-bold uppercase tracking-wider text-navy-internity flex items-center gap-2">
            <BookOpen :size="16" class="text-teal-internity" />
            {{ t('schoolAcademic.categories.mapMajors.selectLabel') }}
          </label>
          <AsyncMultiSelect
            v-model="pickedMajors"
            v-model:search="majorSearch"
            :options="majorOptions"
            :loading="isFetchingMajors"
            :disabled="isSaving"
            :placeholder="t('schoolAcademic.categories.mapMajors.selectPlaceholder')"
          />
          <p v-if="pickedMajors.length > 1" class="text-xs text-amber-700">{{ t('schoolAcademic.categories.mapMajors.bulkNote') }}</p>
          <p v-if="errors.major_ids" class="text-xs text-red-600 font-medium mt-1">{{ errors.major_ids }}</p>
        </div>

        <div class="space-y-3 pt-2 border-t border-slate-200">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <label class="text-xs font-bold uppercase tracking-wider text-navy-internity flex items-center gap-2">
              <Tag :size="16" class="text-teal-internity" />
              {{ t('schoolAcademic.categories.mapMajors.linkedLabel', { count: (values.category_ids || []).length }) }}
              <Loader2 v-if="isFetchingMapped" class="w-4 h-4 ml-2 animate-spin text-teal-internity" />
            </label>
            <div v-if="pickedMajors.length > 0 && allCategories.length > 0" class="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                @click="handleSelectAll"
                class="font-semibold hover:underline cursor-pointer"
              >
                {{ t('schoolAcademic.categories.mapMajors.selectAll') }}
              </Button>
              <Button
                v-if="(values.category_ids || []).length > 0"
                type="button"
                variant="ghost"
                @click="handleClearAll"
                class="font-semibold hover:underline cursor-pointer"
              >
                {{ t('schoolAcademic.categories.mapMajors.resetSelection') }}
              </Button>
            </div>
          </div>

          <FilterContainer v-if="pickedMajors.length > 0 && allCategories.length > 6" :has-active-filters="inPageSearch.length > 0" @reset="inPageSearch = ''">
            <div class="relative items-center">
              <Search class="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
              <Input v-model="inPageSearch" :placeholder="t('schoolAcademic.categories.mapMajors.searchPlaceholder')" class="pl-9" />
            </div>
          </FilterContainer>

          <div v-if="isLoadingCategories" class="flex h-32 flex-col items-center justify-center gap-2 text-slate-500 border border-slate-200 rounded-lg">
            <RefreshCw :size="20" class="text-teal-internity animate-spin" />
            <span class="text-xs font-medium">{{ t('schoolAcademic.categories.mapMajors.loadingCategories') }}</span>
          </div>
          
          <div v-else-if="pickedMajors.length === 0" class="p-8 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
            <BookOpen :size="24" class="mx-auto mb-2 text-slate-500 opacity-50" />
            {{ t('schoolAcademic.categories.mapMajors.selectFirst') }}
          </div>
          
          <div v-else-if="allCategories.length === 0" class="p-8 text-center text-slate-500 text-xs border border-slate-200 rounded-lg bg-slate-50">
            {{ t('schoolAcademic.categories.mapMajors.noCategories') }}
          </div>
          
          <div v-else-if="displayedCategories.length === 0" class="p-8 text-center text-slate-500 text-xs border border-slate-200 rounded-lg bg-slate-50">
            <Search :size="20" class="mx-auto mb-1.5 text-slate-500 opacity-50" />
            {{ t('schoolAcademic.categories.mapMajors.noResults', { query: inPageSearch }) }}
          </div>
          
          <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div
              v-for="cat in displayedCategories"
              :key="cat.id"
              @click="handleToggleCategory(cat.id)"
              :class="[
                'cursor-pointer rounded-lg border p-4 flex flex-col justify-between transition-all duration-200 select-none',
                (values.category_ids || []).includes(cat.id)
                  ? 'border-teal-internity bg-teal-internity/10 shadow-sm ring-1 ring-teal-internity/30'
                  : 'border-slate-200 bg-white hover:border-slate-200/80 hover:bg-slate-50'
              ]"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-2.5">
                  <div class="text-xs font-bold text-navy-internity">{{ cat.name }}</div>
                </div>
                <div v-if="(values.category_ids || []).includes(cat.id)" class="rounded-full bg-teal-internity p-1.5 text-white shrink-0">
                  <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
                </div>
              </div>
              <div v-if="cat.description" class="mt-2.5 text-xs text-slate-500 leading-relaxed line-clamp-2">
                {{ cat.description }}
              </div>
            </div>
          </div>
        </div>

        <p v-if="errors.category_ids" class="text-xs text-red-500">{{ errors.category_ids }}</p>

        <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <Button
            type="button"
            variant="outline"
            @click="router.push({ name: 'school.categories' })"
            :disabled="isSaving"
          >
            <X class="w-4 h-4" />
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            type="submit"
            variant="navy"
            :is-loading="isSaving"
            :disabled="pickedMajors.length === 0 || !values.category_ids?.length || isSaving"
          >
            <Loader2 v-if="isSaving" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ t('schoolAcademic.categories.mapMajors.submit') }}
          </Button>
        </div>
      </form>
    </div>

    <BulkResultDialog
      v-model:open="showResult"
      :title="t('schoolAcademic.categories.mapMajors.bulkResultTitle')"
      entity="major"
      :result="bulkResult"
      @update:open="(open) => { if (!open) goToCategories(); }"
    />
  </div>
</template>
