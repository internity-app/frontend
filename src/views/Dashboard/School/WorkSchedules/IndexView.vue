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
import { useSchoolWorkSchedulesQuery } from '@/hooks/School/WorkSchedules/workSchedule.queries';
import { useDeleteSchoolWorkScheduleMutation } from '@/hooks/School/WorkSchedules/workSchedule.mutations';
import { CalendarClock, Plus, Edit, Trash2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import { WORK_SCHEDULE_DAYS, type SchoolWorkSchedule, type SchoolWorkScheduleFilters } from '@/types/School/WorkSchedules/workSchedule';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('school-work-schedules:create'));
const canUpdate = computed(() => authStore.hasPermission('school-work-schedules:update'));
const canDelete = computed(() => authStore.hasPermission('school-work-schedules:delete'));

const pageIndex = ref(1);
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, () => { pageIndex.value = 1; });
const perPage = ref(10);

const queryFilters = computed<SchoolWorkScheduleFilters>(() => {
  const f: SchoolWorkScheduleFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  return f;
});

const { data, isLoading } = useSchoolWorkSchedulesQuery(queryFilters);
const { mutate: deleteSchedule, isPending: isDeleting } = useDeleteSchoolWorkScheduleMutation();

const hasActiveFilters = computed(() => search.value.trim() !== '');

const handleResetFilters = () => {
  search.value = '';
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const handleDelete = async (schedule: SchoolWorkSchedule) => {
  const confirmed = await confirmDialog({
    title: t('schoolPlacement.workSchedules.index.deleteTitle'),
    message: t('schoolPlacement.workSchedules.index.deleteMessage', { name: schedule.name })
  });
  if (confirmed) deleteSchedule(schedule.id);
};

const formatTime = (value: string | null | undefined) => (value ? value.slice(0, 5) : '-');

const columns = computed<ColumnDef<SchoolWorkSchedule>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyOps.shared.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'name',
    header: t('companyOps.workSchedules.columns.schedule'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.name)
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
        onClick: () => router.push({ name: 'school.work-schedules.edit', params: { id: row.original.id } })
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
      :title="t('schoolPlacement.workSchedules.index.title')"
      :subtitle="t('schoolPlacement.workSchedules.index.subtitle')"
      :icon="CalendarClock"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.work-schedules.create' })">
          <Plus class="w-4 h-4 " /> {{ t('companyOps.workSchedules.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <Input v-model="search" :placeholder="t('companyOps.workSchedules.index.searchPlaceholder')" class="w-full" @update:model-value="pageIndex = 1" />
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
