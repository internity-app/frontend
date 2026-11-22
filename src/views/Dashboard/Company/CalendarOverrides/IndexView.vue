<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { intlLocale } from '@/lib/locale';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { confirmThen } from '@/lib/confirm';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useBranchesQuery, useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { useCalendarOverridesQuery } from '@/hooks/Company/CalendarOverrides/calendarOverride.queries';
import { useDeleteCalendarOverrideMutation } from '@/hooks/Company/CalendarOverrides/calendarOverride.mutations';
import { CalendarOff, Plus, Edit, Trash2 } from '@lucide/vue';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import type { CompanyFilters } from '@/types/School/Companies/company';
import {
  OVERRIDE_TYPE_OPTIONS,
  type CalendarOverride,
  type CalendarOverrideFilters,
  type OverrideType,
} from '@/types/Company/CalendarOverrides/calendarOverride';

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();

const typeLabel = (value: string) => {
  const key = `companyOps.calendarOverrides.types.${value}.label`;
  return te(key) ? t(key) : value;
};

const canCreate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('schedules-override:create'));
const canUpdate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('schedules-override:update'));
const canDelete = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('schedules-override:delete'));

const showCompanyFilter = computed(() => !authStore.isCompanyUser && authStore.hasPermission('companies:read'));
const showBranchFilter = computed(() => authStore.hasPermission('company-branches:read'));
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const { data: companiesData, isFetching: isFetchingCompanies } = showCompanyFilter.value ? useCompanyOptionsQuery(companyFilters) : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const companyId = ref<number | undefined>(undefined);
const branchId = ref<number | undefined>(undefined);
const overrideType = ref<OverrideType | undefined>(undefined);

const branchSearch = ref('');
const branchFilters = computed<BranchFilters>(() => {
  const f: BranchFilters = { per_page: 20, search: branchSearch.value || undefined };
  if (companyId.value) f.company_id = companyId.value;
  return f;
});
const { data: branchesData, isFetching: isFetchingBranches } = showBranchFilter.value ? useBranchesQuery(branchFilters) : { data: ref(undefined), isFetching: ref(false) };
const branchOptions = computed(() => (branchesData.value?.data?.data ?? []).map((b) => ({ value: b.id, label: b.name })));

const queryFilters = computed<CalendarOverrideFilters>(() => {
  const f: CalendarOverrideFilters = { page: pageIndex.value, per_page: perPage.value };
  if (companyId.value) f.company_id = companyId.value;
  if (branchId.value) f.company_branch_id = branchId.value;
  if (overrideType.value) f.override_type = overrideType.value;
  return f;
});

const { data, isLoading } = useCalendarOverridesQuery(queryFilters);
const { mutate: deleteOverride, isPending: isDeleting } = useDeleteCalendarOverrideMutation();
const items = computed<CalendarOverride[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(
  () => companyId.value !== undefined || branchId.value !== undefined || overrideType.value !== undefined
);

const handleResetFilters = () => {
  companyId.value = undefined;
  branchId.value = undefined;
  overrideType.value = undefined;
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

const handleTypeChange = (value: unknown) => {
  overrideType.value = value === 'all' ? undefined : (String(value) as OverrideType);
  resetPage();
};

const handleDelete = (item: CalendarOverride) => {
  confirmThen({
    title: t('companyOps.calendarOverrides.index.deleteTitle'),
    message: t('companyOps.calendarOverrides.index.deleteMessage', { branch: item.branch_name ?? '', range: formatRange(item) })
  }, () => deleteOverride(item.id));
};

const MS_PER_DAY = 86400000;

const parseDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
};

const formatDate = (value: string) =>
  new Date(parseDate(value)).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const dayCount = (item: CalendarOverride) => Math.round((parseDate(item.end_date) - parseDate(item.start_date)) / MS_PER_DAY) + 1;

function formatRange(item: CalendarOverride) {
  return item.start_date === item.end_date
    ? formatDate(item.start_date)
    : `${formatDate(item.start_date)} - ${formatDate(item.end_date)}`;
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyOps.calendarOverrides.index.title')"
      :subtitle="t('companyOps.calendarOverrides.index.subtitle')"
      :icon="CalendarOff"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.calendar-overrides.create' })">
          <Plus class="w-4 h-4 " /> {{ t('companyOps.calendarOverrides.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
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
            v-if="showBranchFilter"
            v-model:search="branchSearch"
            :model-value="branchId ?? null"
            :options="branchOptions"
            :loading="isFetchingBranches"
            :placeholder="t('companyOps.shared.branch')"
            clearable
            @update:model-value="handleBranchChange"
          />

          <Select :model-value="overrideType ?? 'all'" @update:model-value="handleTypeChange">
            <SelectTrigger><SelectValue :placeholder="t('companyOps.calendarOverrides.index.typePlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyOps.calendarOverrides.index.allTypes') }}</SelectItem>
              <SelectItem v-for="opt in OVERRIDE_TYPE_OPTIONS" :key="opt.value" :value="opt.value">
                {{ typeLabel(opt.value) }}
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
              <TableHead>{{ t('companyOps.shared.branch') }}</TableHead>
              <TableHead>{{ t('companyOps.calendarOverrides.columns.dateRange') }}</TableHead>
              <TableHead>{{ t('companyOps.calendarOverrides.columns.type') }}</TableHead>
              <TableHead>{{ t('companyOps.calendarOverrides.columns.notes') }}</TableHead>
              <TableHead>{{ t('companyOps.shared.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-bold text-navy-internity">{{ row.branch_name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm text-slate-700">{{ formatRange(row) }}</span>
                    <span class="text-xs text-slate-500">{{ t('companyOps.shared.daysCount', { count: dayCount(row) }) }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.override_type === 'Holiday' ? 'destructive' : 'success'">
                    {{ typeLabel(row.override_type) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span class="line-clamp-2 text-sm text-slate-600">{{ row.notes || '-' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('companyOps.shared.edit')"
                      @click="router.push({ name: 'company.calendar-overrides.edit', params: { id: row.id } })"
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
