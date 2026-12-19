<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { getDurationDays, getPlacementStatusLabel, getPlacementStatusVariant } from '@/lib/display';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import CompanyOptionSelect from '@/components/ui/async-select/CompanyOptionSelect.vue';
import { useAllocationsQuery, useAllocationFilterOptionsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import AllocationStatusDialog from './_components/AllocationStatusDialog.vue';
import { Edit, UserCheck, UserX } from '@lucide/vue';
import type { Placement } from '@/types/School/Placements/placement';
import type { AllocationFilters, AllocationFilterOptionsParams } from '@/types/Company/Allocations/allocation';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canUpdate = computed(() =>
  authStore.hasPermission('mentor-allocations:update')
  && (authStore.isCompanyUser ? authStore.hasPermission('company-staffs:create') : authStore.canManageCompanySettings)
);

const showCompanyFilter = computed(() => !authStore.isCompanyUser && authStore.hasPermission('companies:read'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, resetPage);
const status = ref<string | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const companyId = ref<number | undefined>(undefined);

const queryFilters = computed<AllocationFilters>(() => {
  const f: AllocationFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (status.value) f.status = status.value;
  if (periodId.value) f.internship_period_id = periodId.value;
  if (companyId.value) f.company_id = companyId.value;
  return f;
});

const optionsParams = ref<AllocationFilterOptionsParams>({});
const { data: allocationOptions, isLoading: isLoadingOptions } = useAllocationFilterOptionsQuery(optionsParams);

const periodOptions = computed(() => allocationOptions.value?.data?.internship_periods ?? []);
const defaultPeriod = computed(() =>
  periodOptions.value.find((p) => p.is_active)
  ?? [...periodOptions.value].sort((a, b) => (b.start_date ?? '').localeCompare(a.start_date ?? ''))[0]
);

watch(
  [periodOptions, periodId],
  () => {
    if (periodId.value === undefined && defaultPeriod.value) {
      periodId.value = defaultPeriod.value.id;
    }
  },
  { immediate: true }
);

const allocationsEnabled = computed(
  () => !isLoadingOptions.value && (periodOptions.value.length === 0 || periodId.value !== undefined)
);
const { data: allocationData, isLoading: isLoadingAllocations } = useAllocationsQuery(queryFilters, allocationsEnabled);
const isLoading = computed(() => isLoadingAllocations.value || isLoadingOptions.value);

const pageData = computed(() => allocationData.value?.data);
const rows = computed<Placement[]>(() => pageData.value?.data ?? []);
const lastPage = computed(() => pageData.value?.meta?.last_page || 1);

const statusOptions = computed(() =>
  (allocationOptions.value?.data?.statuses ?? [])
    .map((item) => ({
      value: item.value,
      label: getPlacementStatusLabel(item.value),
    }))
);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' ||
  status.value !== undefined ||
  companyId.value !== undefined ||
  (periodId.value !== undefined && defaultPeriod.value?.id !== periodId.value)
);

const handleResetFilters = () => {
  search.value = '';
  status.value = undefined;
  periodId.value = defaultPeriod.value?.id;
  companyId.value = undefined;
  resetPage();
};

const showDropDialog = ref(false);
const selectedPlacement = ref<Placement | null>(null);

const canDropStudent = (row: Placement) =>
  canUpdate.value
  && (row.status === 'Active' || row.status === 'Pending')
  && Boolean(row.company_supervisor?.id)
  && Boolean(row.company_branch?.id)
  && Boolean(row.default_work_schedule_id);

const openDropDialog = (row: Placement) => {
  selectedPlacement.value = row;
  showDropDialog.value = true;
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyOps.allocations.index.title')"
      :subtitle="t('companyOps.allocations.index.subtitle')"
      :icon="UserCheck"
    />

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Select
            v-if="periodOptions.length"
            :model-value="periodId ? String(periodId) : undefined"
            @update:model-value="(v) => { periodId = Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('ui.filters.period')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="p in periodOptions" :key="p.id" :value="String(p.id)">
                {{ p.name }}{{ p.is_active ? ` ${t('ui.filters.active')}` : '' }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Input
            v-model="search"
            :placeholder="t('companyOps.allocations.index.searchPlaceholder')"
            @update:model-value="resetPage"
          />

          <CompanyOptionSelect
            v-if="showCompanyFilter"
            v-model="companyId"
            :placeholder="t('companyOps.shared.company')"
            @update:model-value="resetPage"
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
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('companyOps.shared.no') }}</TableHead>
              <TableHead>{{ t('companyOps.allocations.columns.student') }}</TableHead>
              <TableHead>{{ t('companyOps.allocations.columns.placement') }}</TableHead>
              <TableHead>{{ t('companyOps.allocations.columns.period') }}</TableHead>
              <TableHead>{{ t('companyOps.allocations.columns.duration') }}</TableHead>
              <TableHead>{{ t('companyOps.allocations.columns.companySupervisor') }}</TableHead>
              <TableHead>{{ t('companyOps.allocations.columns.schoolSupervisor') }}</TableHead>
              <TableHead>{{ t('companyOps.shared.status') }}</TableHead>
              <TableHead>{{ t('companyOps.shared.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="rows.length">
              <TableRow v-for="(row, idx) in rows" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.student?.full_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.student?.student_number || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.student?.class?.name || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm font-semibold text-navy-internity">{{ row.company_branch?.name || '-' }}</span>
                    <span v-if="row.company?.name" class="text-xs text-slate-500">{{ row.company.name }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-xs text-slate-600">{{ row.internship_period?.name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm text-slate-700">{{ formatDate(row.start_date) }} - {{ formatDate(row.end_date) }}</span>
                    <span v-if="getDurationDays(row.start_date, row.end_date)" class="text-xs text-slate-500">
                      {{ t('companyOps.shared.daysCount', { count: getDurationDays(row.start_date, row.end_date) }) }}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <span v-if="row.company_supervisor" class="text-sm text-slate-700">{{ row.company_supervisor.full_name || '-' }}</span>
                  <Badge v-else variant="warning">{{ t('companyOps.allocations.index.notAllocated') }}</Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700">{{ row.school_supervisor?.full_name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="getPlacementStatusVariant(row.status)">{{ getPlacementStatusLabel(row.status) }}</Badge>
                </TableCell>
                <TableCell>
                  <div class="flex flex-wrap gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="row.company_supervisor ? t('companyOps.allocations.index.change') : t('companyOps.allocations.index.allocate')"
                      @click="router.push({ name: 'company.allocations.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDropStudent(row)"
                      variant="destructive"
                      size="icon"
                      :title="t('companyOps.allocations.statusAction.Dropped.title')"
                      @click="openDropDialog(row)"
                    >
                      <UserX class="w-4 h-4" />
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
        :page-count="lastPage"
        :total-data="pageData?.meta?.total"
        :per-page="perPage"
        :is-loading="isLoading"
        :can-previous-page="pageIndex > 1"
        :can-next-page="pageIndex < lastPage"
        @update:page-index="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>

    <AllocationStatusDialog
      v-model:open="showDropDialog"
      :placement="selectedPlacement"
    />
  </div>
</template>
