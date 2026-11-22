<script setup lang="ts">
import { ref, computed, watch, watchEffect } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { confirmThen } from '@/lib/confirm';
import { usePagination } from '@/composables/Common/usePagination';

import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Plus, Trash2, Edit, Loader2, Save, X, GitFork, Building2 } from '@lucide/vue';
import { useSchoolCategoriesQuery, useCategoryDetailQuery } from '@/hooks/School/Categories/category.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useSchoolCompaniesQuery } from '@/hooks/School/Companies/company.queries';
import {
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation
} from '@/hooks/School/Categories/category.mutations';
import type { Category } from '@/types/School/Categories/category';
import type { MajorFilters } from '@/types/School/Majors/major';
import type { CompanyFilters } from '@/types/School/Companies/company';

const { t } = useI18n();
const authStore = useAuthStore();
const isModalOpen = ref(false);

const canCreate = computed(() => authStore.hasPermission('categories:create'));
const canUpdate = computed(() => authStore.hasPermission('categories:update'));
const canDelete = computed(() => authStore.hasPermission('categories:delete'));
const editingId = ref<number | null>(null);

const { pageIndex, perPage, resetPage, handlePageChange } = usePagination();
const search = ref('');
const selectedMajor = ref<number | null>(null);
const selectedCompany = ref<number | null>(null);
const debouncedSearch = useDebounce(search, 400);

const queryFilters = computed(() => {
  const f: Record<string, string | number> = {
    page: pageIndex.value,
    per_page: perPage.value,
    search: debouncedSearch.value.trim(),
  };
  if (selectedMajor.value) f.major_id = selectedMajor.value;
  if (selectedCompany.value) f.company_id = selectedCompany.value;
  return f;
});

watch([debouncedSearch, selectedMajor, selectedCompany], resetPage);

const resetFilters = () => {
  search.value = '';
  selectedMajor.value = null;
  selectedCompany.value = null;
  resetPage();
};

const { data, isLoading } = useSchoolCategoriesQuery(queryFilters);
const items = computed<Category[]>(() => data.value?.data?.data ?? []);
const canReadMajors = computed(() => authStore.hasPermission('classes:read'));
const majorSearch = ref('');
const majorFilters = computed<MajorFilters>(() => ({ per_page: 20, search: majorSearch.value || undefined }));
const { data: majorsData, isFetching: isFetchingMajors } = canReadMajors.value ? useSchoolMajorsListQuery(undefined, majorFilters) : { data: ref(undefined), isFetching: ref(false) };
const majorOptions = computed(() => (majorsData.value?.data?.data ?? []).map((m) => ({ value: m.id, label: m.name })));
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined, scope: 'all' }));
const canReadCompanies = computed(() => authStore.hasPermission('companies:read'));
const { data: companiesData, isFetching: isFetchingCompanies } = canReadCompanies.value ? useSchoolCompaniesQuery(companyFilters) : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));
const createMutation = useCreateCategoryMutation();
const updateMutation = useUpdateCategoryMutation();
const deleteMutation = useDeleteCategoryMutation();

const schema = computed(() =>
  z.object({
    name: z.string().trim().min(1, t('schoolAcademic.categories.index.validation.nameRequired')).max(100, t('schoolAcademic.categories.index.validation.nameMax')),
    description: z.string().max(1000, t('schoolAcademic.categories.index.validation.descriptionMax')).nullable().optional(),
  })
);

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
  initialValues: {
    name: '',
    description: '',
  }
});

const openCreate = () => {
  editingId.value = null;
  resetForm();
  isModalOpen.value = true;
};

const openEdit = (item: Category) => {
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail } = useCategoryDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== editingId.value) return;
  resetForm({ values: { name: item.name, description: item.description ?? '' } });
  isPrefilled.value = true;
});

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolAcademic.categories.index.confirmDelete') }, () => deleteMutation.mutate(id));
};

const onModalSubmit = handleSubmit(async (formValues) => {
  try {
    if (editingId.value) {
      await updateMutation.mutateAsync({
        id: editingId.value,
        payload: {
          name: formValues.name,
          description: formValues.description?.trim() || null,
        }
      });
    } else {
      await createMutation.mutateAsync({
        name: formValues.name,
        description: formValues.description?.trim() || undefined,
      });
    }
    isModalOpen.value = false;
  } catch (error) {
  }
});
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="t('schoolAcademic.categories.index.title')" :subtitle="t('schoolAcademic.categories.index.subtitle')">
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="openCreate">
          <Plus class="w-4 h-4" />
          {{ t('schoolAcademic.categories.index.add') }}
        </Button>
        <Button v-if="canUpdate" variant="outline" @click="$router.push({ name: 'school.categories.map-majors' })">
          <GitFork class="w-4 h-4" />
          {{ t('schoolAcademic.categories.index.mapMajors') }}
        </Button>
        <Button v-if="canUpdate && canReadCompanies" variant="outline" @click="$router.push({ name: 'school.categories.map-companies' })">
          <Building2 class="w-4 h-4" />
          {{ t('schoolAcademic.categories.index.mapCompanies') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="search.length > 0 || !!selectedMajor || !!selectedCompany" @reset="resetFilters">
          <Input v-model="search" :placeholder="t('schoolAcademic.categories.index.searchPlaceholder')" />
          <AsyncSelect
            v-if="canReadMajors"
            v-model="selectedMajor"
            v-model:search="majorSearch"
            :options="majorOptions"
            :loading="isFetchingMajors"
            :placeholder="t('schoolAcademic.categories.index.allMajors')"
            clearable
          />
          <AsyncSelect
            v-if="canReadCompanies"
            v-model="selectedCompany"
            v-model:search="companySearch"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('schoolAcademic.categories.index.allCompanies')"
            clearable
          />
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolAcademic.categories.index.columns.no') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.categories.index.columns.name') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.categories.index.columns.description') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.categories.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>{{ row.name }}</TableCell>
                <TableCell>
                  <span v-if="row.description" class="line-clamp-2 text-slate-600">{{ row.description }}</span>
                  <span v-else class="italic text-slate-400">{{ t('schoolAcademic.categories.index.noDescription') }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('schoolAcademic.categories.index.editTitle')"
                      @click="openEdit(row)"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolAcademic.categories.index.deleteTitle')"
                      @click="handleDelete(row.id)"
                    >
                      <Trash2 class="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            </template>
            <TableEmpty v-else-if="!isLoading" />
          </TableBody>
        </Table>
      </div>

      <TablePagination
        :page-index="pageIndex"
        :page-count="data?.data?.meta?.last_page || 1"
        :total-data="data?.data?.meta?.total"
        :per-page="perPage"
        :is-loading="isLoading"
        :can-previous-page="pageIndex > 1"
        :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
        @update:page-index="handlePageChange"
      />
    </div>

    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ editingId ? t('schoolAcademic.categories.index.editTitle') : t('schoolAcademic.categories.index.add') }}</DialogTitle>
          <DialogDescription>
            {{ editingId ? t('schoolAcademic.categories.index.dialog.editDesc') : t('schoolAcademic.categories.index.dialog.addDesc') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-600" /></div>
        <form v-else @submit.prevent="onModalSubmit" class="space-y-4">
          <div class="space-y-1.5">
            <label class="text-sm font-medium">{{ t('schoolAcademic.categories.index.form.name') }} <span class="text-red-500">*</span></label>
            <Input :model-value="values.name" @update:model-value="(val) => (values.name = String(val ?? ''))" :placeholder="t('schoolAcademic.categories.index.form.namePlaceholder')" />
          </div>

          <div class="space-y-1.5">
            <label class="text-sm font-medium">{{ t('schoolAcademic.categories.index.form.description') }}</label>
            <Textarea :model-value="values.description ?? ''" @update:model-value="(val) => (values.description = String(val ?? ''))" :placeholder="t('schoolAcademic.categories.index.form.descriptionPlaceholder')" />
          </div>

          <DialogFooter class="pt-4">
            <Button type="button" variant="outline" @click="isModalOpen = false">
              <X class="w-4 h-4" />
              {{ t('common.actions.cancel') }}
            </Button>
            <Button type="submit" variant="navy" :disabled="createMutation.isPending.value || updateMutation.isPending.value">
              <Loader2 v-if="createMutation.isPending.value || updateMutation.isPending.value" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" />
              {{ t('common.actions.save') }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
