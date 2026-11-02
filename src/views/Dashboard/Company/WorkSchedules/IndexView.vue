<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { confirmThen } from '@/lib/confirm';
import { formatClock } from '@/lib/date';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useBranchesQuery, useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { useWorkSchedulesQuery } from '@/hooks/Company/WorkSchedules/workSchedule.queries';
import { useDeleteWorkScheduleMutation } from '@/hooks/Company/WorkSchedules/workSchedule.mutations';
import { CalendarClock, Plus, Edit, Trash2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import type { CompanyFilters } from '@/types/School/Companies/company';
import { WORK_SCHEDULE_DAYS, type WorkSchedule, type WorkScheduleFilters } from '@/types/Company/WorkSchedules/workSchedule';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

// Halaman tambah, ubah, dan hapus hanya untuk pengguna perusahaan; sekolah cukup melihat daftar.
const canCreate = computed(() => authStore.isCompanyUser && authStore.hasPermission('work-schedules:create'));
const canUpdate = computed(() => authStore.isCompanyUser && authStore.hasPermission('work-schedules:update'));
const canDelete = computed(() => authStore.isCompanyUser && authStore.hasPermission('work-schedules:delete'));

const showCompanyFilter = computed(() => !authStore.isCompanyUser && authStore.hasPermission('companies:read'));
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const { data: companiesData, isFetching: isFetchingCompanies } = showCompanyFilter.value ? useCompanyOptionsQuery(companyFilters) : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, resetPage);
const companyId = ref<number | undefined>(undefined);
const branchId = ref<number | undefined>(undefined);

const branchSearch = ref('');
const branchFilters = computed<BranchFilters>(() => {
  const f: BranchFilters = { per_page: 20, search: branchSearch.value || undefined };
  if (companyId.value) f.company_id = companyId.value;
  return f;
});
const { data: branchesData, isFetching: isFetchingBranches } = authStore.hasPermission('company-branches:read') ? useBranchesQuery(branchFilters) : { data: ref(undefined), isFetching: ref(false) };
const branchOptions = computed(() => (branchesData.value?.data?.data ?? []).map((b) => ({ value: b.id, label: b.name })));

const queryFilters = computed<WorkScheduleFilters>(() => {
  const f: WorkScheduleFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (companyId.value) f.company_id = companyId.value;
  if (branchId.value) f.company_branch_id = branchId.value;
  return f;
});

const { data, isLoading } = useWorkSchedulesQuery(queryFilters);
const { mutate: deleteSchedule, isPending: isDeleting } = useDeleteWorkScheduleMutation();

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' || companyId.value !== undefined || branchId.value !== undefined
);

const handleResetFilters = () => {
  search.value = '';
  companyId.value = undefined;
  branchId.value = undefined;
  resetPage();
};

const handleCompanyChange = (value: unknown) => {
  companyId.value = value === null ? undefined : Number(value);
  branchId.value = undefined;
  resetPage();
};

const handleBranchChange = (value: string | number | null) => {
  branchId.value = value === null ? undefined : Number(value);
  resetPage();
};

const handleDelete = (schedule: WorkSchedule) => {
  confirmThen({
    title: t('companyOps.workSchedules.index.deleteTitle'),
    message: t('companyOps.workSchedules.index.deleteMessage', { name: schedule.name })
  }, () => deleteSchedule(schedule.id));
};


const columns = computed<ColumnDef<WorkSchedule>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyOps.shared.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'name',
    header: t('companyOps.workSchedules.columns.schedule'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.name),
      row.original.company_branch
        ? h('span', { class: 'text-xs text-slate-500' }, row.original.company_branch.name)
        : null
    ])
  },
  {
    id: 'work_time',
    header: t('companyOps.workSchedules.columns.workHours'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, `${formatClock(row.original.work_start_time)} - ${formatClock(row.original.work_end_time)}`)
  },
  {
    id: 'late_after',
    header: t('companyOps.workSchedules.columns.lateAfter'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, formatClock(row.original.late_after))
  },
  {
    id: 'days',
    header: t('companyOps.workSchedules.columns.workDays'),
    cell: ({ row }) => h('div', { class: 'flex flex-wrap gap-1' }, WORK_SCHEDULE_DAYS.map((day) =>
      h(Badge, { key: day.key, variant: row.original[day.key] ? 'teal' : 'outline' }, () => t(`companyOps.workSchedules.days.${day.key}.short`))
    ))
  },
  {
    id: 'is_active',
    header: t('companyOps.shared.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => row.original.is_active ? t('companyOps.shared.active') : t('companyOps.shared.inactive'))
  },
  {
    id: 'actions',
    header: t('companyOps.shared.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyOps.shared.edit'),
        onClick: () => router.push({ name: 'company.work-schedules.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
      canDelete.value && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: t('common.actions.delete'),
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
      :title="t('companyOps.workSchedules.index.title')"
      :subtitle="t('companyOps.workSchedules.index.subtitle')"
      :icon="CalendarClock"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.work-schedules.create' })">
          <Plus class="w-4 h-4 " /> {{ t('companyOps.workSchedules.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <Input v-model="search" :placeholder="t('companyOps.workSchedules.index.searchPlaceholder')" class="flex-1" @update:model-value="resetPage" />

        <div v-if="showCompanyFilter" class="w-full sm:w-64">
          <AsyncSelect
            v-model:search="companySearch"
            :model-value="companyId ?? null"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('companyOps.shared.company')"
            clearable
            @update:model-value="handleCompanyChange"
          />
        </div>

        <div class="w-full sm:w-64">
          <AsyncSelect
            v-model:search="branchSearch"
            :model-value="branchId ?? null"
            :options="branchOptions"
            :loading="isFetchingBranches"
            :placeholder="t('companyOps.shared.branch')"
            clearable
            @update:model-value="handleBranchChange"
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
