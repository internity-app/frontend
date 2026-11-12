<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Building2, Tag, Save, X, RefreshCw, Info, Search, Loader2 } from '@lucide/vue';

import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AsyncMultiSelect, { type AsyncMultiSelectOption } from '@/components/ui/async-select/AsyncMultiSelect.vue';
import BulkResultDialog from '@/components/ui/BulkResultDialog.vue';

import { useSchoolCategoriesListQuery, useCategoriesByCompanyQuery } from '@/hooks/School/Categories/category.queries';
import { useBulkMapCompanyCategoriesMutation, useMapCompanyCategoriesMutation } from '@/hooks/School/Categories/category.mutations';
import { useSchoolCompaniesQuery } from '@/hooks/School/Companies/company.queries';
import { confirmThen } from '@/lib/confirm';
import { useAuthStore } from '@/stores/auth';
import type { BulkResult } from '@/types/api';
import type { Company, CompanyFilters } from '@/types/School/Companies/company';
import type { Category } from '@/types/School/Categories/category';

const { t } = useI18n();
const router = useRouter();

const authStore = useAuthStore();
const canReadCategories = authStore.hasPermission('categories:read');
const { data: categoriesData, isLoading: isLoadingCategories } = canReadCategories ? useSchoolCategoriesListQuery() : { data: ref(undefined), isLoading: ref(false) };
const companySearch = ref('');
const onlyUnmapped = ref(false);
const companyFilters = computed<CompanyFilters>(() => ({
  per_page: 20,
  search: companySearch.value || undefined,
  scope: 'all',
  has_categories: onlyUnmapped.value ? false : undefined,
}));
const { data: companiesData, isFetching: isFetchingCompanies } = authStore.hasPermission('companies:read')
  ? useSchoolCompaniesQuery(companyFilters)
  : { data: ref(undefined), isFetching: ref(false) };

const allCategories = computed(() => {
  const data = categoriesData.value?.data;
  return Array.isArray(data) ? data : (data?.data || []);
});
const companyOptions = computed(() => {
  const data = companiesData.value?.data;
  const arr = Array.isArray(data) ? data : (data?.data || []);
  return arr.map((company: Company) => ({
    label: company.name,
    value: company.id,
  }));
});




const schema = computed(() =>
  z.object({
    company_ids: z.array(z.number()).min(1, t('schoolAcademic.categories.mapCompanies.validation.companyRequired')),
    category_ids: z.array(z.number()).min(1, t('schoolAcademic.categories.mapCompanies.validation.categoryMin')),
  })
);

const { handleSubmit, errors, setFieldValue, values } = useForm({
  validationSchema: schema,
  initialValues: {
    company_ids: [] as number[],
    category_ids: [] as number[],
  },
});

const pickedCompanies = ref<AsyncMultiSelectOption[]>([]);
watch(pickedCompanies, (list) => setFieldValue('company_ids', list.map((company) => company.value)));

const selectedCompanyRef = computed(() => (pickedCompanies.value.length === 1 ? String(pickedCompanies.value[0].value) : null));
const { data: mappedCategoriesData, isFetching: isFetchingMapped } = canReadCategories
  ? useCategoriesByCompanyQuery(selectedCompanyRef)
  : { data: ref(undefined), isFetching: ref(false) };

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

const mapCompanyMutation = useMapCompanyCategoriesMutation();
const bulkMapMutation = useBulkMapCompanyCategoriesMutation();
const isSaving = computed(() => mapCompanyMutation.isPending.value || bulkMapMutation.isPending.value);

const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);
const goToCategories = () => router.push({ name: 'school.categories' });

const onSubmit = handleSubmit(async (formValues) => {
  if (formValues.company_ids.length === 1) {
    try {
      await mapCompanyMutation.mutateAsync({
        companyId: formValues.company_ids[0],
        payload: { category_ids: formValues.category_ids },
      });
      goToCategories();
    } catch (error) {
    }
    return;
  }

  confirmThen({
    title: t('schoolAcademic.categories.mapCompanies.bulkConfirm.title'),
    message: t('schoolAcademic.categories.mapCompanies.bulkConfirm.message', { count: formValues.company_ids.length }),
  }, () => bulkMapMutation.mutate(
    { company_ids: formValues.company_ids, category_ids: formValues.category_ids },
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
      :title="t('schoolAcademic.categories.mapCompanies.title')"
      :subtitle="t('schoolAcademic.categories.mapCompanies.subtitle')"
      back-url="/dashboard/school/categories"
      :icon="Building2"
    />

    <div class="bg-teal-internity/5 border border-teal-internity/20 rounded-lg p-4 flex items-start gap-3">
      <Info :size="18" class="text-teal-internity mt-0.5 shrink-0" />
      <div class="text-xs text-navy-internity leading-relaxed">
        <span class="font-bold">{{ t('schoolAcademic.categories.mapCompanies.guideLabel') }}</span> {{ t('schoolAcademic.categories.mapCompanies.guideText') }}
      </div>
    </div>

    <div class="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6">
      <form novalidate @submit.prevent="onSubmit" class="space-y-6">
        <div class="space-y-2 w-full max-w-xl">
          <label class="text-xs font-bold uppercase tracking-wider text-navy-internity flex items-center gap-2">
            <Building2 :size="16" class="text-teal-internity" />
            {{ t('schoolAcademic.categories.mapCompanies.selectLabel') }}
          </label>
          <AsyncMultiSelect
            v-model="pickedCompanies"
            v-model:search="companySearch"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :disabled="isSaving"
            :placeholder="t('schoolAcademic.categories.mapCompanies.selectPlaceholder')"
          />
          <label class="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
            <input v-model="onlyUnmapped" type="checkbox" class="size-4 accent-teal-600 cursor-pointer" :disabled="isSaving" />
            {{ t('schoolAcademic.categories.mapCompanies.onlyUnmapped') }}
          </label>
          <p v-if="pickedCompanies.length > 1" class="text-xs text-amber-700">{{ t('schoolAcademic.categories.mapCompanies.bulkNote') }}</p>
          <p v-if="errors.company_ids" class="text-xs text-red-600 font-medium mt-1">{{ errors.company_ids }}</p>
        </div>

        <div class="space-y-3 pt-2 border-t border-slate-200">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <label class="text-xs font-bold uppercase tracking-wider text-navy-internity flex items-center gap-2">
              <Tag :size="16" class="text-teal-internity" />
              {{ t('schoolAcademic.categories.mapCompanies.linkedLabel', { count: (values.category_ids || []).length }) }}
              <Loader2 v-if="isFetchingMapped" class="w-4 h-4 ml-2 animate-spin text-teal-internity" />
            </label>
            <div v-if="pickedCompanies.length > 0 && allCategories.length > 0" class="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                @click="handleSelectAll"
                class="font-semibold hover:underline cursor-pointer"
              >
                {{ t('schoolAcademic.categories.mapCompanies.selectAll') }}
              </Button>
              <Button
                v-if="(values.category_ids || []).length > 0"
                type="button"
                variant="ghost"
                @click="handleClearAll"
                class="font-semibold hover:underline cursor-pointer"
              >
                {{ t('schoolAcademic.categories.mapCompanies.resetSelection') }}
              </Button>
            </div>
          </div>

          <FilterContainer v-if="pickedCompanies.length > 0 && allCategories.length > 6" :has-active-filters="inPageSearch.length > 0" @reset="inPageSearch = ''">
            <div class="relative items-center">
              <Search class="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
              <Input v-model="inPageSearch" :placeholder="t('schoolAcademic.categories.mapCompanies.searchPlaceholder')" class="pl-9" />
            </div>
          </FilterContainer>

          <div v-if="isLoadingCategories" class="flex h-32 flex-col items-center justify-center gap-2 text-slate-500 border border-slate-200 rounded-lg">
            <RefreshCw :size="20" class="text-teal-internity animate-spin" />
            <span class="text-xs font-medium">{{ t('schoolAcademic.categories.mapCompanies.loadingCategories') }}</span>
          </div>
          
          <div v-else-if="pickedCompanies.length === 0" class="p-8 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
            <Building2 :size="24" class="mx-auto mb-2 text-slate-500 opacity-50" />
            {{ t('schoolAcademic.categories.mapCompanies.selectFirst') }}
          </div>
          
          <div v-else-if="allCategories.length === 0" class="p-8 text-center text-slate-500 text-xs border border-slate-200 rounded-lg bg-slate-50">
            {{ t('schoolAcademic.categories.mapCompanies.noCategories') }}
          </div>
          
          <div v-else-if="displayedCategories.length === 0" class="p-8 text-center text-slate-500 text-xs border border-slate-200 rounded-lg bg-slate-50">
            <Search :size="20" class="mx-auto mb-1.5 text-slate-500 opacity-50" />
            {{ t('schoolAcademic.categories.mapCompanies.noResults', { query: inPageSearch }) }}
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
            :disabled="pickedCompanies.length === 0 || !values.category_ids?.length || isSaving"
          >
            <Loader2 v-if="isSaving" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ t('schoolAcademic.categories.mapCompanies.submit') }}
          </Button>
        </div>
      </form>
    </div>

    <BulkResultDialog
      v-model:open="showResult"
      :title="t('schoolAcademic.categories.mapCompanies.bulkResultTitle')"
      entity="company"
      :result="bulkResult"
      @update:open="(open) => { if (!open) goToCategories(); }"
    />
  </div>
</template>
