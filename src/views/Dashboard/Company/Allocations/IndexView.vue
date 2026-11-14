<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { getDurationDays, getPlacementStatusLabel, getPlacementStatusVariant } from '@/lib/display';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { useAllocationsQuery, useAllocationFilterOptionsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { UserCheck, Edit } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Placement } from '@/types/School/Placements/placement';
import type { CompanyFilters } from '@/types/School/Companies/company';
import { ALLOCATION_STATUS_OPTIONS, type AllocationFilters, type AllocationFilterOptionsParams } from '@/types/Company/Allocations/allocation';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canUpdate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('mentor-allocations:update'));

const showCompanyFilter = computed(() => !authStore.isCompanyUser && authStore.hasPermission('companies:read'));
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const { data: companiesData, isFetching: isFetchingCompanies } = showCompanyFilter.value ? useCompanyOptionsQuery(companyFilters) : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, resetPage);
const status = ref<string | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const academicYearId = ref<number | undefined>(undefined);
const companyId = ref<number | undefined>(undefined);

const queryFilters = computed<AllocationFilters>(() => {
  const f: AllocationFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (status.value) f.status = status.value;
  if (periodId.value) f.internship_period_id = periodId.value;
  if (companyId.value) f.company_id = companyId.value;
  return f;
});

const optionsParams = computed<AllocationFilterOptionsParams>(() => companyId.value ? { company_id: companyId.value } : {});

const { data: allocationData, isLoading } = useAllocationsQuery(queryFilters);
const { data: allocationOptions } = useAllocationFilterOptionsQuery(optionsParams);

const pageData = computed(() => allocationData.value?.data);
const rows = computed<Placement[]>(() => pageData.value?.data ?? []);
const lastPage = computed(() => pageData.value?.meta?.last_page || 1);

const periodOptions = computed(() => allocationOptions.value?.data?.internship_periods ?? []);
const statusOptions = computed(() =>
  (allocationOptions.value?.data?.statuses ?? [])
    .filter((item) => ALLOCATION_STATUS_OPTIONS.includes(item.value))
    .map((item) => ({
      value: item.value,
      label: getPlacementStatusLabel(item.value),
    }))
);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' ||
  status.value !== undefined ||
  companyId.value !== undefined
);

const handleResetFilters = () => {
  search.value = '';
  status.value = undefined;
  periodId.value = undefined;
  academicYearId.value = undefined;
  companyId.value = undefined;
  resetPage();
};

const handleCompanyChange = (value: unknown) => {
  companyId.value = value === null ? undefined : Number(value);
  resetPage();
};

const columns = computed<ColumnDef<Placement>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyOps.shared.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'student',
    header: t('companyOps.allocations.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student?.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student?.student_number || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student?.class?.name || '-')
    ])
  },
  {
    id: 'placement',
    header: t('companyOps.allocations.columns.placement'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm font-semibold text-navy-internity' }, row.original.company_branch?.name || '-'),
      row.original.company?.name ? h('span', { class: 'text-xs text-slate-500' }, row.original.company.name) : null
    ])
  },
  {
    id: 'period',
    header: t('companyOps.allocations.columns.period'),
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, row.original.internship_period?.name || '-')
  },
  {
    id: 'duration',
    header: t('companyOps.allocations.columns.duration'),
    cell: ({ row }) => {
      const days = getDurationDays(row.original.start_date, row.original.end_date);
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-sm text-slate-700' }, `${formatDate(row.original.start_date)} - ${formatDate(row.original.end_date)}`),
        days ? h('span', { class: 'text-xs text-slate-500' }, t('companyOps.shared.daysCount', { count: days })) : null
      ]);
    }
  },
  {
    id: 'company_supervisor',
    header: t('companyOps.allocations.columns.companySupervisor'),
    cell: ({ row }) => row.original.company_supervisor
      ? h('span', { class: 'text-sm text-slate-700' }, row.original.company_supervisor.full_name || '-')
      : h(Badge, { variant: 'warning' }, () => t('companyOps.allocations.index.notAllocated'))
  },
  {
    id: 'school_supervisor',
    header: t('companyOps.allocations.columns.schoolSupervisor'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.school_supervisor?.full_name || '-')
  },
  {
    accessorKey: 'status',
    header: t('companyOps.shared.status'),
    cell: ({ row }) => h(Badge, { variant: getPlacementStatusVariant(row.original.status) }, () => getPlacementStatusLabel(row.original.status))
  },
  {
    id: 'actions',
    header: t('companyOps.shared.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: row.original.company_supervisor ? t('companyOps.allocations.index.change') : t('companyOps.allocations.index.allocate'),
        onClick: () => router.push({ name: 'company.allocations.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' }))
    ])
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyOps.allocations.index.title')"
      :subtitle="t('companyOps.allocations.index.subtitle')"
      :icon="UserCheck"
    />

    <BaseTable
      :columns="columns"
      :data="rows"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="lastPage"
      :total-data="pageData?.meta?.total"
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < lastPage"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    >
      <template #toolbar>
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            :academic-years="[]"
            :periods="periodOptions"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="periodId"
            @update:period-id="resetPage"
          />

          <Input
            v-model="search"
            :placeholder="t('companyOps.allocations.index.searchPlaceholder')"
            @update:model-value="resetPage"
          />

          <AsyncSelect
            v-if="showCompanyFilter"
            v-model:search="companySearch"
            :model-value="companyId ?? null"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('companyOps.shared.company')"
            clearable
            @update:model-value="handleCompanyChange"
          />

          <Select
            :model-value="status ?? 'all'"
            @update:model-value="(v) => { status = v === 'all' ? undefined : String(v); resetPage(); }"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('companyOps.allocations.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyOps.allocations.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in statusOptions" :key="st.value" :value="st.value">
                {{ st.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </template>
    </BaseTable>
  </div>
</template>
