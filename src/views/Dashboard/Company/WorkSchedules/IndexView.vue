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
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useBranchesQuery, useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { useWorkSchedulesQuery } from '@/hooks/Company/WorkSchedules/workSchedule.queries';
import { useDeleteWorkScheduleMutation } from '@/hooks/Company/WorkSchedules/workSchedule.mutations';
import { CalendarClock, Plus, Edit, Trash2 } from '@lucide/vue';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import type { CompanyFilters } from '@/types/School/Companies/company';
import { WORK_SCHEDULE_DAYS, type WorkSchedule, type WorkScheduleFilters } from '@/types/Company/WorkSchedules/workSchedule';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('work-schedules:create'));
const canUpdate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('work-schedules:update'));
const canDelete = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('work-schedules:delete'));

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

          <AsyncSelect
            v-if="authStore.hasPermission('company-branches:read')"
            v-model:search="branchSearch"
            :model-value="branchId ?? null"
            :options="branchOptions"
            :loading="isFetchingBranches"
            :placeholder="t('companyOps.shared.branch')"
            clearable
            @update:model-value="handleBranchChange"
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
                      :variant="row[day.key] ? 'teal' : 'outline'"
                    >
                      {{ t(`companyOps.workSchedules.days.${day.key}.short`) }}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_active ? 'success' : 'outline'">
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
