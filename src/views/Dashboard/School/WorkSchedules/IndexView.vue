<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { formatClock } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useSchoolWorkSchedulesQuery } from '@/hooks/School/WorkSchedules/workSchedule.queries';
import { useDeleteSchoolWorkScheduleMutation } from '@/hooks/School/WorkSchedules/workSchedule.mutations';
import { CalendarClock, Plus, Edit, Trash2 } from '@lucide/vue';
import { WORK_SCHEDULE_DAYS, type SchoolWorkSchedule, type SchoolWorkScheduleFilters } from '@/types/School/WorkSchedules/workSchedule';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('school-work-schedules:create'));
const canUpdate = computed(() => authStore.hasPermission('school-work-schedules:update'));
const canDelete = computed(() => authStore.hasPermission('school-work-schedules:delete'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const status = ref<'all' | 'active' | 'inactive'>('all');
watch([debouncedSearch, status], resetPage);

const queryFilters = computed<SchoolWorkScheduleFilters>(() => {
  const f: SchoolWorkScheduleFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (status.value !== 'all') f.is_active = status.value === 'active';
  return f;
});

const { data, isLoading } = useSchoolWorkSchedulesQuery(queryFilters);
const { mutate: deleteSchedule, isPending: isDeleting } = useDeleteSchoolWorkScheduleMutation();
const items = computed<SchoolWorkSchedule[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() => search.value.trim() !== '' || status.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  status.value = 'all';
  resetPage();
};

const handleDelete = (schedule: SchoolWorkSchedule) => {
  confirmThen({
    title: t('schoolPlacement.workSchedules.index.deleteTitle'),
    message: t('schoolPlacement.workSchedules.index.deleteMessage', { name: schedule.name })
  }, () => deleteSchedule(schedule.id));
};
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input v-model="search" :placeholder="t('companyOps.workSchedules.index.searchPlaceholder')" />
          <Select v-model="status">
            <SelectTrigger>
              <SelectValue :placeholder="t('companyOps.shared.allStatuses')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyOps.shared.allStatuses') }}</SelectItem>
              <SelectItem value="active">{{ t('companyOps.shared.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('companyOps.shared.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('companyOps.shared.no') }}</TableHead>
              <TableHead>{{ t('companyOps.workSchedules.columns.schedule') }}</TableHead>
              <TableHead>{{ t('companyOps.workSchedules.columns.workHours') }}</TableHead>
              <TableHead>{{ t('companyOps.workSchedules.columns.lateAfter') }}</TableHead>
              <TableHead>{{ t('companyOps.workSchedules.columns.workDays') }}</TableHead>
              <TableHead>{{ t('companyOps.shared.status') }}</TableHead>
              <TableHead>{{ t('companyOps.shared.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-bold text-navy-internity">{{ row.name }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700">{{ formatClock(row.work_start_time) }} - {{ formatClock(row.work_end_time) }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700">{{ formatClock(row.late_after) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-wrap gap-1">
                    <Badge
                      v-for="day in WORK_SCHEDULE_DAYS"
                      :key="day.key"
                      :variant="row[day.key] ? 'teal' : 'secondary'"
                    >
                      {{ t(`companyOps.workSchedules.days.${day.key}.short`) }}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_active ? 'success' : 'secondary'">
                    {{ row.is_active ? t('companyOps.shared.active') : t('companyOps.shared.inactive') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('companyOps.shared.edit')"
                      @click="router.push({ name: 'school.work-schedules.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('common.actions.delete')"
                      :disabled="isDeleting"
                      @click="handleDelete(row)"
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
        @update:per-page="handlePerPageChange"
      />
    </div>
  </div>
</template>
