<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { confirmThen } from '@/lib/confirm';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useCompanyAssessmentTemplatesQuery } from '@/hooks/Company/AssessmentTemplates/assessmentTemplate.queries';
import { useDeleteCompanyAssessmentTemplateMutation } from '@/hooks/Company/AssessmentTemplates/assessmentTemplate.mutations';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { ClipboardList, Plus, Edit, Trash2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { CompanyAssessmentTemplate, CompanyAssessmentTemplateFilters } from '@/types/Company/AssessmentTemplates/assessmentTemplate';
import type { CompanyFilters } from '@/types/School/Companies/company';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canManageOwned = computed(() => authStore.isCompanyUser || authStore.isSuperAdmin);
const canCreate = computed(() => canManageOwned.value && authStore.hasPermission('company-assessment-templates:create'));
const canUpdate = computed(() => canManageOwned.value && authStore.hasPermission('company-assessment-templates:update'));
const canDelete = computed(() => canManageOwned.value && authStore.hasPermission('company-assessment-templates:delete'));

const showCompanyFilter = computed(() => !authStore.isCompanyUser);
const canListCompanies = computed(() => showCompanyFilter.value && authStore.hasPermission('companies:read'));
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const { data: companiesData, isFetching: isFetchingCompanies } = useCompanyOptionsQuery(companyFilters, canListCompanies);
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, resetPage);
const companyId = ref<number | undefined>(undefined);

const queryFilters = computed<CompanyAssessmentTemplateFilters>(() => {
  const f: CompanyAssessmentTemplateFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (companyId.value) f.company_id = companyId.value;
  return f;
});

const { data, isLoading } = useCompanyAssessmentTemplatesQuery(queryFilters);
const { mutate: deleteTemplate, isPending: isDeleting } = useDeleteCompanyAssessmentTemplateMutation();

const hasActiveFilters = computed(() => search.value.trim() !== '' || companyId.value !== undefined);

const handleResetFilters = () => {
  search.value = '';
  companyId.value = undefined;
  resetPage();
};

const handleCompanyChange = (value: unknown) => {
  companyId.value = value === null ? undefined : Number(value);
  resetPage();
};

const handleDelete = (template: CompanyAssessmentTemplate) => {
  confirmThen({
    title: t('companyAssessment.assessmentTemplates.index.deleteTitle'),
    message: t('companyAssessment.assessmentTemplates.index.deleteMessage', { name: template.name })
  }, () => deleteTemplate(template.id));
};

const totalWeight = (template: CompanyAssessmentTemplate) =>
  (template.items ?? []).reduce((sum, item) => sum + (Number(item.weight) || 0), 0);

const columns = computed<ColumnDef<CompanyAssessmentTemplate>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyAssessment.assessmentTemplates.index.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'name',
    header: t('companyAssessment.assessmentTemplates.index.columns.name'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.name)
  },
  ...(showCompanyFilter.value ? [{
    id: 'company',
    header: t('companyAssessment.assessmentTemplates.index.columns.company'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.company?.name || '-')
  } satisfies ColumnDef<CompanyAssessmentTemplate>] : []),
  {
    id: 'items_count',
    header: t('companyAssessment.assessmentTemplates.index.columns.itemsCount'),
    cell: ({ row }) => h(Badge, { variant: 'secondary' }, () => t('companyAssessment.assessmentTemplates.index.itemsCount', { count: row.original.items?.length || 0 }))
  },
  {
    id: 'total_weight',
    header: t('companyAssessment.assessmentTemplates.index.columns.totalWeight'),
    cell: ({ row }) => {
      const total = totalWeight(row.original);
      return h(Badge, { variant: total === 100 ? 'success' : 'outline' }, () => `${total}%`);
    }
  },
  {
    id: 'created_at',
    header: t('companyAssessment.assessmentTemplates.index.columns.created'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, formatDate(row.original.created_at))
  },
  {
    id: 'actions',
    header: t('companyAssessment.assessmentTemplates.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyAssessment.assessmentTemplates.index.edit'),
        onClick: () => router.push({ name: 'company.assessment-templates.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
      canDelete.value && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: t('companyAssessment.assessmentTemplates.index.delete'),
        disabled: isDeleting.value,
        onClick: () => handleDelete(row.original)
      }, () => h(Trash2, { class: 'w-4 h-4' }))
    ])
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyAssessment.assessmentTemplates.index.title')"
      :subtitle="t('companyAssessment.assessmentTemplates.index.subtitle')"
      :icon="ClipboardList"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.assessment-templates.create' })">
          <Plus class="w-4 h-4 " /> {{ t('companyAssessment.assessmentTemplates.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <Input v-model="search" :placeholder="t('companyAssessment.assessmentTemplates.index.searchPlaceholder')" class="w-full" @update:model-value="resetPage" />

        <div v-if="canListCompanies" class="w-full">
          <AsyncSelect
            v-model:search="companySearch"
            :model-value="companyId ?? null"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('companyAssessment.assessmentTemplates.index.companyPlaceholder')"
            clearable
            @update:model-value="handleCompanyChange"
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
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
