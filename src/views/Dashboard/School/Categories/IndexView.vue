<script setup lang="ts">
import { h, ref, computed, watch, watchEffect } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { confirmThen } from '@/lib/confirm';
import { usePagination } from '@/composables/Common/usePagination';

import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Plus, Trash2, Edit, Loader2, Save, X, GitFork, Building2 } from 'lucide-vue-next';
import { useSchoolCategoriesQuery, useCategoryDetailQuery } from '@/hooks/School/Categories/category.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useSchoolCompaniesQuery } from '@/hooks/School/Companies/company.queries';
import {
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation
} from '@/hooks/School/Categories/category.mutations';
import type { ColumnDef } from '@tanstack/vue-table';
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
const canReadMajors = computed(() => authStore.hasPermission('classes:read'));
const majorSearch = ref('');
const majorFilters = computed<MajorFilters>(() => ({ per_page: 20, search: majorSearch.value || undefined }));
const { data: majorsData, isFetching: isFetchingMajors } = canReadMajors.value ? useSchoolMajorsListQuery(undefined, majorFilters) : { data: ref(undefined), isFetching: ref(false) };
const majorOptions = computed(() => (majorsData.value?.data?.data ?? []).map((m) => ({ value: m.id, label: m.name })));
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const canReadCompanies = computed(() => authStore.hasPermission('companies:read'));
const { data: companiesData, isFetching: isFetchingCompanies } = canReadCompanies.value ? useSchoolCompaniesQuery(companyFilters) : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));
const createMutation = useCreateCategoryMutation();
const updateMutation = useUpdateCategoryMutation();
const deleteMutation = useDeleteCategoryMutation();

const schema = computed(() => toTypedSchema(
  z.object({
    name: z.string().trim().min(1, t('schoolAcademic.categories.index.validation.nameRequired')).max(100, t('schoolAcademic.categories.index.validation.nameMax')),
    description: z.string().max(1000, t('schoolAcademic.categories.index.validation.descriptionMax')).nullable().optional(),
  })
));

const { handleSubmit, errors, resetForm, values, setFieldValue } = useForm({
  validationSchema: schema,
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

const columns = computed<ColumnDef<Category>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolAcademic.categories.index.columns.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'name',
    header: t('schoolAcademic.categories.index.columns.name'),
  },
  {
    accessorKey: 'description',
    header: t('schoolAcademic.categories.index.columns.description'),
    cell: ({ row }) => {
      const val = row.original.description;
      return val ? h('span', { class: 'text-slate-600 line-clamp-2' }, val) : h('span', { class: 'text-slate-400 italic' }, t('schoolAcademic.categories.index.noDescription'));
    }
  },
  {
    id: 'actions',
    header: t('schoolAcademic.categories.index.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolAcademic.categories.index.editTitle'),
          onClick: () => openEdit(row.original)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolAcademic.categories.index.deleteTitle'),
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="t('schoolAcademic.categories.index.title')" :subtitle="t('schoolAcademic.categories.index.subtitle')">
      <template #action>
        <Button v-if="canUpdate" variant="gradientTeal" @click="$router.push({ name: 'school.categories.map-majors' })">
            <GitFork class="w-4 h-4" />
            {{ t('schoolAcademic.categories.index.mapMajors') }}
          </Button>
          <Button v-if="canUpdate && canReadCompanies" variant="gradientNavy" @click="$router.push({ name: 'school.categories.map-companies' })">
            <Building2 class="w-4 h-4" />
            {{ t('schoolAcademic.categories.index.mapCompanies') }}
          </Button>
          <Button v-if="canCreate" variant="teal" @click="openCreate">
            <Plus class="w-4 h-4" />
            {{ t('schoolAcademic.categories.index.add') }}
          </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="search.length > 0 || !!selectedMajor || !!selectedCompany" @reset="resetFilters">
      <div class="flex flex-col sm:flex-row gap-4 flex-wrap w-full">
        <div class="flex-1 min-w-48">
          <Input v-model="search" :placeholder="t('schoolAcademic.categories.index.searchPlaceholder')" class="w-full" />
        </div>
        <div v-if="canReadMajors" class="w-full sm:w-48">
          <AsyncSelect
            v-model="selectedMajor"
            v-model:search="majorSearch"
            :options="majorOptions"
            :loading="isFetchingMajors"
            :placeholder="t('schoolAcademic.categories.index.allMajors')"
            clearable
          />
        </div>
        <div v-if="canReadCompanies" class="w-full sm:w-48">
          <AsyncSelect
            v-model="selectedCompany"
            v-model:search="companySearch"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('schoolAcademic.categories.index.allCompanies')"
            clearable
          />
        </div>
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="data?.data?.data || []"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
    />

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
            <Input :model-value="values.name" @update:model-value="(val) => setFieldValue('name', String(val ?? ''))" :placeholder="t('schoolAcademic.categories.index.form.namePlaceholder')" />
            <p v-if="errors.name" class="text-xs text-red-500">{{ errors.name }}</p>
          </div>

          <div class="space-y-1.5">
            <label class="text-sm font-medium">{{ t('schoolAcademic.categories.index.form.description') }}</label>
            <Textarea :model-value="values.description ?? ''" @update:model-value="(val) => setFieldValue('description', String(val ?? ''))" :placeholder="t('schoolAcademic.categories.index.form.descriptionPlaceholder')" />
            <p v-if="errors.description" class="text-xs text-red-500">{{ errors.description }}</p>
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
