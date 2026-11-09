<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAssessmentTemplatesQuery } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.queries';
import { useDeleteAssessmentTemplateMutation, useUpdateAssessmentTemplateMutation } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.mutations';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { ClipboardList, Plus, Edit, Trash2, Power } from '@lucide/vue';
import { confirmThen } from '@/lib/confirm';
import type { ColumnDef } from '@tanstack/vue-table';
import { ASSESSOR_MODES, type AssessmentTemplate, type AssessmentTemplateFilters, type AssessorMode } from '@/types/School/AssessmentTemplates/assessmentTemplate';

type StatusFilter = 'all' | 'active' | 'inactive';

const MODE_VARIANTS: Record<AssessorMode, 'navy' | 'teal' | 'tealOutline'> = {
  school: 'navy',
  company: 'teal',
  all: 'tealOutline',
};

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('school-assessment-templates:create'));
const canUpdate = computed(() => authStore.hasPermission('school-assessment-templates:update'));
const canDelete = computed(() => authStore.hasPermission('school-assessment-templates:delete'));
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const search = ref('');
const periodId = ref<number | undefined>(undefined);
const academicYearId = ref<number | undefined>(undefined);
const modeFilter = ref<AssessorMode | 'all'>('all');
const statusFilter = ref<StatusFilter>('all');
const debouncedSearch = useDebounce(search, 400);

watch([debouncedSearch, modeFilter, statusFilter], resetPage);

const queryFilters = computed<AssessmentTemplateFilters>(() => {
  const f: AssessmentTemplateFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (periodId.value) f.internship_period_id = periodId.value;
  if (modeFilter.value !== 'all') f.assessor_mode = modeFilter.value;
  if (statusFilter.value !== 'all') f.is_active = statusFilter.value === 'active';
  return f;
});

const { data, isLoading } = useAssessmentTemplatesQuery(queryFilters);
const { data: filterOptions } = authStore.hasPermission('placements:read') ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };
const { mutate: deleteTemplate, isPending: isDeleting } = useDeleteAssessmentTemplateMutation();
const { mutate: updateTemplate, isPending: isUpdating } = useUpdateAssessmentTemplateMutation();

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' || modeFilter.value !== 'all' || statusFilter.value !== 'all'
);

const handleResetFilters = () => {
  search.value = '';
  periodId.value = undefined;
  academicYearId.value = undefined;
  modeFilter.value = 'all';
  statusFilter.value = 'all';
  resetPagination();
};

const handleDelete = (id: number) => {
  confirmThen({
    title: t('assessment.templates.index.deleteTitle'),
    message: t('assessment.templates.index.deleteMessage')
  }, () => deleteTemplate(id));
};

const targetLabel = (isAll: boolean, items: Array<{ name: string }> | undefined, allKey: string) =>
  isAll ? t(allKey) : (items ?? []).map((item) => item.name).join(', ') || '-';

const columns = computed<ColumnDef<AssessmentTemplate>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('assessment.common.number')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'name',
    header: t('assessment.templates.index.columns.name'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.name),
      h('span', { class: 'text-xs text-slate-500' }, row.original.internship_period?.name || '-')
    ])
  },
  {
    id: 'mode',
    header: t('assessment.templates.index.columns.mode'),
    cell: ({ row }) => h(Badge, { variant: MODE_VARIANTS[row.original.assessor_mode] }, () => t(`assessment.mode.${row.original.assessor_mode}`))
  },
  {
    id: 'majors',
    header: t('assessment.templates.index.columns.majors'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, targetLabel(row.original.is_all_majors, row.original.majors, 'assessment.templates.index.allMajors'))
  },
  {
    id: 'companies',
    header: t('assessment.templates.index.columns.companies'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, targetLabel(row.original.is_all_companies, row.original.companies, 'assessment.templates.index.allCompanies'))
  },
  {
    id: 'components',
    header: t('assessment.templates.index.columns.components'),
    cell: ({ row }) => h(Badge, { variant: 'secondary' }, () => t('assessment.templates.index.componentsCount', { count: row.original.components?.length ?? 0 }))
  },
  {
    id: 'status',
    header: t('assessment.templates.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => t(`assessment.templates.status.${row.original.is_active ? 'active' : 'inactive'}`))
  },
  {
    id: 'actions',
    header: t('assessment.common.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t(row.original.is_active ? 'assessment.templates.index.deactivate' : 'assessment.templates.index.activate'),
        disabled: isUpdating.value,
        onClick: () => updateTemplate({ id: row.original.id, payload: { is_active: !row.original.is_active } })
      }, () => h(Power, { class: row.original.is_active ? 'w-4 h-4 text-teal-600' : 'w-4 h-4 text-slate-500' })),
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('assessment.common.edit'),
        onClick: () => router.push({ name: 'school.assessment-templates.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
      canDelete.value && !row.original.has_assessments && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: t('assessment.common.delete'),
        disabled: isDeleting.value,
        onClick: () => handleDelete(row.original.id)
      }, () => h(Trash2, { class: 'w-4 h-4' }))
    ])
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('assessment.templates.index.title')"
      :subtitle="t('assessment.templates.index.subtitle')"
      :icon="ClipboardList"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.assessment-templates.create' })">
          <Plus class="w-4 h-4" /> {{ t('assessment.templates.index.create') }}
        </Button>
      </template>
    </PageHeader>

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
    >
      <template #toolbar>
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            :academic-years="filterOptions?.data?.academic_years || []"
            :periods="filterOptions?.data?.internship_periods || []"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="periodId"
            @update:period-id="resetPage"
          />

          <Input v-model="search" :placeholder="t('assessment.templates.index.searchPlaceholder')" />
          <Select v-model="modeFilter">
            <SelectTrigger><SelectValue :placeholder="t('assessment.templates.index.allModes')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('assessment.templates.index.allModes') }}</SelectItem>
              <SelectItem v-for="mode in ASSESSOR_MODES" :key="mode" :value="mode">{{ t(`assessment.mode.${mode}`) }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="statusFilter">
            <SelectTrigger><SelectValue :placeholder="t('assessment.templates.index.allStatuses')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('assessment.templates.index.allStatuses') }}</SelectItem>
              <SelectItem value="active">{{ t('assessment.templates.status.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('assessment.templates.status.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </template>
    </BaseTable>
  </div>
</template>
