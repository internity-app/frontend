<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { intlLocale } from '@/lib/locale';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { confirmThen } from '@/lib/confirm';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useBranchesQuery, useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { useCalendarOverridesQuery } from '@/hooks/Company/CalendarOverrides/calendarOverride.queries';
import { useDeleteCalendarOverrideMutation } from '@/hooks/Company/CalendarOverrides/calendarOverride.mutations';
import { CalendarOff, Plus, Edit, Trash2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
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

// Halaman tambah, ubah, dan hapus hanya untuk pengguna perusahaan; sekolah cukup melihat daftar.
const canCreate = computed(() => authStore.isCompanyUser && authStore.hasPermission('schedules-override:create'));
const canUpdate = computed(() => authStore.isCompanyUser && authStore.hasPermission('schedules-override:update'));
const canDelete = computed(() => authStore.isCompanyUser && authStore.hasPermission('schedules-override:delete'));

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

const columns = computed<ColumnDef<CalendarOverride>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyOps.shared.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'branch',
    header: t('companyOps.shared.branch'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.branch_name || '-')
  },
  {
    id: 'range',
    header: t('companyOps.calendarOverrides.columns.dateRange'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm text-slate-700' }, formatRange(row.original)),
      h('span', { class: 'text-xs text-slate-500' }, t('companyOps.shared.daysCount', { count: dayCount(row.original) }))
    ])
  },
  {
    id: 'type',
    header: t('companyOps.calendarOverrides.columns.type'),
    cell: ({ row }) => {
      const isHoliday = row.original.override_type === 'Holiday';
      return h(Badge, { variant: isHoliday ? 'destructive' : 'success' }, () => typeLabel(row.original.override_type));
    }
  },
  {
    id: 'notes',
    header: t('companyOps.calendarOverrides.columns.notes'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600 line-clamp-2' }, row.original.notes || '-')
  },
  {
    id: 'actions',
    header: t('companyOps.shared.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyOps.shared.edit'),
        onClick: () => router.push({ name: 'company.calendar-overrides.edit', params: { id: row.original.id } })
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

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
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

        <div v-if="showBranchFilter" class="w-full">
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

        <div class="w-full">
          <Select :model-value="overrideType ?? 'all'" @update:model-value="handleTypeChange">
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.calendarOverrides.index.typePlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyOps.calendarOverrides.index.allTypes') }}</SelectItem>
              <SelectItem v-for="opt in OVERRIDE_TYPE_OPTIONS" :key="opt.value" :value="opt.value">
                {{ typeLabel(opt.value) }}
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
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
