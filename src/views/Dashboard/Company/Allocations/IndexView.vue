<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAllocationsQuery, useAllocationFilterOptionsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { usePlacementsQuery, usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { UserCheck, Edit } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Placement, PlacementStatus } from '@/types/School/Placements/placement';
import { ALLOCATION_STATUS_OPTIONS, type AllocationFilters, type AllocationFilterOptionsParams } from '@/types/Company/Allocations/allocation';

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();

const statusLabel = (value: string, fallback?: string) =>
  te(`companyOps.allocations.status.${value}`) ? t(`companyOps.allocations.status.${value}`) : (fallback ?? value);

/**
 * Backend (resolveCompanyId) menolak 400 "Company ID not found" untuk akun non-perusahaan,
 * sehingga akun tersebut membaca daftar dari v1/school/placements.
 */
const isCompany = computed(() => authStore.isCompanyUser);
const isNotCompany = computed(() => !authStore.isCompanyUser);
const canReadPlacements = computed(() => isNotCompany.value && authStore.hasPermission('placements:read'));
const canUpdate = computed(() =>
  authStore.hasPermission('mentor-allocations:update') && authStore.isCompanyUser
);

const pageIndex = ref(1);
const perPage = ref(10);
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, () => { pageIndex.value = 1; });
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

const optionsParams = computed<AllocationFilterOptionsParams>(() => ({}));

const { data: allocationData, isLoading: isLoadingAllocations } = useAllocationsQuery(queryFilters, isCompany);
const { data: placementData, isLoading: isLoadingPlacements } = usePlacementsQuery(queryFilters, canReadPlacements);
const { data: allocationOptions } = useAllocationFilterOptionsQuery(optionsParams, isCompany);
const { data: placementOptions } = usePlacementFilterOptionsQuery(canReadPlacements);

const pageData = computed(() => (isCompany.value ? allocationData.value?.data : placementData.value?.data));
const rows = computed<Placement[]>(() => pageData.value?.data ?? []);
const lastPage = computed(() => pageData.value?.meta?.last_page || 1);
const isLoading = computed(() => (isCompany.value ? isLoadingAllocations.value : isLoadingPlacements.value));

const academicYearOptions = computed(() => (isCompany.value ? [] : placementOptions.value?.data?.academic_years ?? []));
const periodOptions = computed(() =>
  (isCompany.value ? allocationOptions.value?.data?.internship_periods : placementOptions.value?.data?.internship_periods) ?? []
);
const companyOptions = computed(() => placementOptions.value?.data?.companies ?? []);
const statusOptions = computed(() =>
  isCompany.value
    ? (allocationOptions.value?.data?.statuses ?? [])
        .filter((item) => ALLOCATION_STATUS_OPTIONS.includes(item.value))
        .map((item) => ({
          value: item.value,
          label: statusLabel(item.value, item.label),
        }))
    : ALLOCATION_STATUS_OPTIONS.map((value) => ({ value, label: statusLabel(value) }))
);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' ||
  status.value !== undefined ||
  periodId.value !== undefined ||
  academicYearId.value !== undefined ||
  companyId.value !== undefined
);

const resetPage = () => {
  pageIndex.value = 1;
};

const handleResetFilters = () => {
  search.value = '';
  status.value = undefined;
  periodId.value = undefined;
  academicYearId.value = undefined;
  companyId.value = undefined;
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const getStatusVariant = (value: PlacementStatus): BadgeVariants['variant'] => {
  switch (value) {
    case 'Active': return 'success';
    case 'Pending': return 'warning';
    case 'Completed': return 'teal';
    case 'Cancelled': return 'destructive';
    case 'Dropped': return 'outline';
    case 'Draft':
    default: return 'secondary';
  }
};

const getDurationDays = (start: string | null, end: string | null) => {
  if (!start || !end) return null;
  const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1;
  return diff > 0 ? diff : null;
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
    cell: ({ row }) => h(Badge, {
      variant: getStatusVariant(row.original.status),
      class: row.original.status === 'Dropped' ? 'border-red-300 text-red-600' : undefined
    }, () => statusLabel(row.original.status))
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

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AcademicPeriodFilter
        :academic-years="academicYearOptions"
        :periods="periodOptions"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="periodId"
        @update:period-id="resetPage"
      />

      <div class="grid grid-cols-1 gap-4" :class="isNotCompany ? 'sm:grid-cols-3' : 'sm:grid-cols-2'">
        <Input
          v-model="search"
          :placeholder="t('companyOps.allocations.index.searchPlaceholder')"
          class="w-full"
          @update:model-value="resetPage"
        />

        <Select
          :model-value="status ?? 'all'"
          @update:model-value="(v) => { status = v === 'all' ? undefined : String(v); resetPage(); }"
        >
          <SelectTrigger class="w-full">
            <SelectValue :placeholder="t('companyOps.allocations.index.statusPlaceholder')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('companyOps.allocations.index.allStatuses') }}</SelectItem>
            <SelectItem v-for="st in statusOptions" :key="st.value" :value="st.value">
              {{ st.label }}
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          v-if="isNotCompany"
          :model-value="companyId ? String(companyId) : 'all'"
          @update:model-value="(v) => { companyId = v === 'all' ? undefined : Number(v); resetPage(); }"
        >
          <SelectTrigger class="w-full">
            <SelectValue :placeholder="t('companyOps.shared.company')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('companyOps.shared.allCompanies') }}</SelectItem>
            <SelectItem v-for="cmp in companyOptions" :key="cmp.id" :value="String(cmp.id)">
              {{ cmp.name }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </FilterContainer>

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
      @update:page-index="(p: number) => (pageIndex = p)"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
