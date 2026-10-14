<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { confirmDialog } from '@/lib/confirm';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useBranchesQuery, useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { useWorkSchedulesQuery } from '@/hooks/Company/WorkSchedules/workSchedule.queries';
import { useDeleteWorkScheduleMutation } from '@/hooks/Company/WorkSchedules/workSchedule.mutations';
import { CalendarClock, Plus, Edit, Trash2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import { WORK_SCHEDULE_DAYS, type WorkSchedule, type WorkScheduleFilters } from '@/types/Company/WorkSchedules/workSchedule';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canWrite = computed(() => authStore.isCompanyUser || authStore.isSuperAdmin);
const canCreate = computed(() => canWrite.value && authStore.hasPermission('work-schedules:create'));
const canUpdate = computed(() => canWrite.value && authStore.hasPermission('work-schedules:update'));
const canDelete = computed(() => canWrite.value && authStore.hasPermission('work-schedules:delete'));

const showCompanyFilter = computed(() => !authStore.isCompanyUser);
const canListCompanies = computed(() => showCompanyFilter.value && authStore.hasPermission('companies:read'));
const { data: companiesData } = useCompanyOptionsQuery(canListCompanies);
const companyOptions = computed(() => companiesData.value?.data?.data ?? []);

const pageIndex = ref(1);
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, () => { pageIndex.value = 1; });
const companyId = ref<number | undefined>(undefined);
const branchId = ref<number | undefined>(undefined);
const perPage = ref(10);

const canListBranches = computed(() => authStore.hasPermission('company-branches:read'));
const branchFilters = computed<BranchFilters>(() => {
  const f: BranchFilters = { per_page: 100 };
  if (companyId.value) f.company_id = companyId.value;
  return f;
});
const { data: branchesData } = useBranchesQuery(branchFilters, canListBranches);
const branchOptions = computed(() => branchesData.value?.data?.data ?? []);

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
  pageIndex.value = 1;
};

const handleCompanyChange = (value: unknown) => {
  companyId.value = value === 'all' ? undefined : Number(value);
  branchId.value = undefined;
  pageIndex.value = 1;
};

const handleBranchChange = (value: unknown) => {
  branchId.value = value === 'all' ? undefined : Number(value);
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const handleDelete = async (schedule: WorkSchedule) => {
  const confirmed = await confirmDialog({
    title: t('companyOps.workSchedules.index.deleteTitle'),
    message: t('companyOps.workSchedules.index.deleteMessage', { name: schedule.name })
  });
  if (confirmed) deleteSchedule(schedule.id);
};

const formatTime = (value: string | null | undefined) => (value ? value.slice(0, 5) : '-');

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
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, `${formatTime(row.original.work_start_time)} - ${formatTime(row.original.work_end_time)}`)
  },
  {
    id: 'late_after',
    header: t('companyOps.workSchedules.columns.lateAfter'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, formatTime(row.original.late_after))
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
        <Input v-model="search" :placeholder="t('companyOps.workSchedules.index.searchPlaceholder')" class="flex-1" @update:model-value="pageIndex = 1" />

        <div v-if="showCompanyFilter && companyOptions.length > 0" class="w-full sm:w-64">
          <Select :model-value="companyId ? String(companyId) : 'all'" @update:model-value="handleCompanyChange">
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.shared.company')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyOps.shared.allCompanies') }}</SelectItem>
              <SelectItem v-for="company in companyOptions" :key="company.id" :value="String(company.id)">
                {{ company.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div v-if="branchOptions.length > 0" class="w-full sm:w-64">
          <Select :model-value="branchId ? String(branchId) : 'all'" @update:model-value="handleBranchChange">
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.shared.branch')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyOps.shared.allBranches') }}</SelectItem>
              <SelectItem v-for="branch in branchOptions" :key="branch.id" :value="String(branch.id)">
                {{ branch.name }}
              </SelectItem>
            </SelectContent>
          </Select>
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
      @update:page-index="(val: number) => pageIndex = val"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
