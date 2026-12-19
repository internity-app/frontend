<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { confirmThen } from '@/lib/confirm';
import { formatClock } from '@/lib/date';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import CompanyOptionSelect from '@/components/ui/async-select/CompanyOptionSelect.vue';
import BranchOptionSelect from '@/components/ui/async-select/BranchOptionSelect.vue';
import { useWorkSchedulesQuery } from '@/hooks/Company/WorkSchedules/workSchedule.queries';
import { useDeleteWorkScheduleMutation } from '@/hooks/Company/WorkSchedules/workSchedule.mutations';
import { CalendarClock, Plus, Edit, Trash2 } from '@lucide/vue';
import { WORK_SCHEDULE_DAYS, type WorkSchedule, type WorkScheduleFilters } from '@/types/Company/WorkSchedules/workSchedule';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('work-schedules:create'));
const canUpdate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('work-schedules:update'));
const canDelete = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('work-schedules:delete'));

const showCompanyFilter = computed(() => !authStore.isCompanyUser && authStore.hasPermission('companies:read'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, resetPage);
const companyId = ref<number | undefined>(undefined);
const branchId = ref<number | undefined>(undefined);

const queryFilters = computed<WorkScheduleFilters>(() => {
  const f: WorkScheduleFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (companyId.value) f.company_id = companyId.value;
  if (branchId.value) f.company_branch_id = branchId.value;
  return f;
});

const { data, isLoading } = useWorkSchedulesQuery(queryFilters);
const { mutate: deleteSchedule, isPending: isDeleting } = useDeleteWorkScheduleMutation();
const items = computed<WorkSchedule[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' || companyId.value !== undefined || branchId.value !== undefined
);

const handleResetFilters = () => {
  search.value = '';
  companyId.value = undefined;
  branchId.value = undefined;
  resetPage();
};

const handleCompanyChange = () => {
  branchId.value = undefined;
  resetPage();
};

const handleDelete = (schedule: WorkSchedule) => {
  confirmThen({
    title: t('companyOps.workSchedules.index.deleteTitle'),
    message: t('companyOps.workSchedules.index.deleteMessage', { name: schedule.name })
  }, () => deleteSchedule(schedule.id));
};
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input v-model="search" :placeholder="t('companyOps.workSchedules.index.searchPlaceholder')" />

          <CompanyOptionSelect
            v-if="showCompanyFilter"
            v-model="companyId"
            :placeholder="t('companyOps.shared.company')"
            @update:model-value="handleCompanyChange"
          />

          <BranchOptionSelect
            v-if="authStore.hasPermission('company-branches:read')"
            v-model="branchId"
            :company-id="companyId"
            :placeholder="t('companyOps.shared.branch')"
            @update:model-value="resetPage"
          />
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
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.name }}</span>
                    <span v-if="row.company_branch" class="text-xs text-slate-500">{{ row.company_branch.name }}</span>
                  </div>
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
                      @click="router.push({ name: 'company.work-schedules.edit', params: { id: row.id } })"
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
