<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import PlacementOptionSelect from '@/components/ui/async-select/PlacementOptionSelect.vue';
import BulkResultDialog from '@/components/ui/BulkResultDialog.vue';
import { usePlacementsQuery, usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useFinalizePlacementMutation, useBulkFinalizePlacementMutation } from '@/hooks/School/Placements/placement.mutations';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { GraduationCap, CheckCheck, CheckCircle } from '@lucide/vue';
import { usePagination } from '@/composables/Common/usePagination';
import { BULK_MAX_ITEMS, bulkSelectColumn, useBulkSelection } from '@/composables/Common/useBulkSelection';
import { confirmDialog } from '@/lib/confirm';
import { getDurationDays, getPlacementLocation, getPlacementStatusLabel, getPlacementStatusVariant } from '@/lib/display';
import { useAuthStore } from '@/stores/auth';
import type { ColumnDef } from '@tanstack/vue-table';
import type { BulkResult } from '@/types/api';
import type { MajorFilters } from '@/types/School/Majors/major';
import { FINALIZABLE_STATUS_OPTIONS } from '@/types/School/Placements/placement';
import type { Placement, PlacementFilters, PlacementStatus } from '@/types/School/Placements/placement';

const { t } = useI18n();
const authStore = useAuthStore();

const canFinalize = computed(() =>
  authStore.hasPermission('alumni-archive:update') ||
  authStore.hasPermission('alumni-archive:approve') ||
  authStore.hasPermission('placements:update')
);

const DEFAULT_STATUS: PlacementStatus = 'Active';

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();

const filters = ref<PlacementFilters>({
  search: '',
  status: DEFAULT_STATUS,
  company_id: undefined,
  internship_period_id: undefined,
  school_supervisor_id: undefined,
  major_id: undefined,
  class_id: undefined
});
const academicYearId = ref<number | undefined>(undefined);

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

const queryFilters = computed(() => {
  const f: PlacementFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.status) f.status = filters.value.status;
  if (filters.value.company_id) f.company_id = filters.value.company_id;
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  if (filters.value.school_supervisor_id) f.school_supervisor_id = filters.value.school_supervisor_id;
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  if (filters.value.class_id) f.class_id = filters.value.class_id;
  return f;
});

const classSearch = ref('');
const classQueryFilters = computed<Record<string, string | number>>(() => {
  const f: Record<string, string | number> = { per_page: 20 };
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  if (classSearch.value) f.search = classSearch.value;
  return f;
});

/**
 * Route Finalize juga terbuka untuk alumni-archive:*, jadi tiap query hanya dijalankan bila izinnya ada
 * (placements:read untuk placement, classes:read untuk jurusan dan kelas).
 */
const canReadPlacements = authStore.hasPermission('placements:read');
const canReadClasses = authStore.hasPermission('classes:read');
const { data, isLoading } = canReadPlacements ? usePlacementsQuery(queryFilters) : { data: ref(undefined), isLoading: ref(false) };
const { data: filterOptions } = canReadPlacements ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };
const majorSearch = ref('');
const majorFilters = computed<MajorFilters>(() => ({ per_page: 20, search: majorSearch.value || undefined }));
const { data: majorsData, isFetching: isFetchingMajors } = canReadClasses ? useSchoolMajorsListQuery(undefined, majorFilters) : { data: ref(undefined), isFetching: ref(false) };
const majorOptions = computed(() => (majorsData.value?.data?.data ?? []).map((m) => ({ value: m.id, label: m.name })));
const { data: classesData, isFetching: isFetchingClasses } = canReadClasses ? useSchoolClassesQuery(classQueryFilters) : { data: ref(undefined), isFetching: ref(false) };
const classOptions = computed(() => (classesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));
const { mutate: finalizePlacement, isPending: isFinalizing } = useFinalizePlacementMutation();
const { mutate: bulkFinalize, isPending: isBulkFinalizing } = useBulkFinalizePlacementMutation();

const isProcessing = computed(() => isFinalizing.value || isBulkFinalizing.value);

const placements = computed<Placement[]>(() => data.value?.data?.data || []);

const isSelectable = (placement: Placement) => placement.status !== 'Completed';

const selection = useBulkSelection();
const { selectedIds } = selection;
const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    filters.value.status !== DEFAULT_STATUS ||
    filters.value.company_id !== undefined ||
    filters.value.school_supervisor_id !== undefined ||
    filters.value.major_id !== undefined ||
    filters.value.class_id !== undefined
  );
});

const handleResetFilters = () => {
  filters.value = {
    search: '',
    status: DEFAULT_STATUS,
    company_id: undefined,
    internship_period_id: undefined,
    school_supervisor_id: undefined,
    major_id: undefined,
    class_id: undefined
  };
  academicYearId.value = undefined;
  resetPage();
};

const handleMajorChange = (value: string | number | null) => {
  filters.value.major_id = value === null ? undefined : Number(value);
  filters.value.class_id = undefined;
  resetPage();
};

const handleFinalizeOne = async (placement: Placement) => {
  const confirmed = await confirmDialog({
    title: t('schoolPlacement.placements.finalize.confirmOne.title'),
    message: t('schoolPlacement.placements.finalize.confirmOne.message', {
      name: placement.student?.full_name || t('schoolPlacement.placements.finalize.studentFallback'),
      effect: t('schoolPlacement.placements.finalize.effect')
    }),
    confirmText: t('schoolPlacement.placements.finalize.confirmOne.confirmText'),
    variant: 'navy'
  });
  if (!confirmed) return;
  finalizePlacement(placement.id, {
    onSuccess: () => {
      selectedIds.value = selectedIds.value.filter((id) => id !== placement.id);
    }
  });
};

const handleFinalizeSelected = async () => {
  if (selectedIds.value.length === 0) return;
  const confirmed = await confirmDialog({
    title: t('schoolPlacement.placements.finalize.confirmBulk.title'),
    message: t('schoolPlacement.placements.finalize.confirmBulk.message', {
      count: selectedIds.value.length,
      effect: t('schoolPlacement.placements.finalize.effect')
    }),
    confirmText: t('schoolPlacement.placements.finalize.confirmBulk.confirmText'),
    variant: 'navy'
  });
  if (!confirmed) return;
  bulkFinalize(
    { placementIds: selectedIds.value },
    {
      onSuccess: (res) => {
        selection.clear();
        if (res.data.skipped.length > 0) {
          bulkResult.value = res.data;
          showResult.value = true;
        }
      }
    }
  );
};

const identityLine = (label: string, value: string | null | undefined) =>
  value ? h('span', { class: 'flex gap-1.5 text-xs' }, [h('span', { class: 'text-slate-400' }, label), h('span', { class: 'text-slate-600' }, value)]) : null;

const columns = computed<ColumnDef<Placement>[]>(() => [
  bulkSelectColumn<Placement>({
    selection,
    rows: () => placements.value,
    title: t('schoolPlacement.placements.finalize.selectAll'),
    isSelectable,
    isDisabled: () => isProcessing.value
  }),
  {
    id: 'student',
    header: t('schoolPlacement.placements.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col gap-0.5' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student?.full_name || '-'),
      identityLine(t('ui.studentIdentity.nis'), row.original.student?.student_number),
      identityLine(t('ui.studentIdentity.class'), row.original.student?.class?.name)
    ])
  },
  {
    id: 'placement',
    header: t('schoolPlacement.placements.columns.placement'),
    cell: ({ row }) => {
      const location = getPlacementLocation(row.original);
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-sm font-semibold text-navy-internity' }, location.title),
        h('span', { class: 'text-xs text-slate-500' }, location.subtitle)
      ]);
    }
  },
  {
    id: 'period',
    header: t('schoolPlacement.placements.columns.period'),
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, row.original.internship_period?.name || '-')
  },
  {
    id: 'duration',
    header: t('schoolPlacement.placements.columns.duration'),
    cell: ({ row }) => {
      const days = getDurationDays(row.original.start_date, row.original.end_date);
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-sm text-slate-700' }, `${formatDate(row.original.start_date)} - ${formatDate(row.original.end_date)}`),
        days ? h('span', { class: 'text-xs text-slate-500' }, t('schoolPlacement.placements.days', { count: days })) : null
      ]);
    }
  },
  {
    accessorKey: 'status',
    header: t('schoolPlacement.placements.columns.status'),
    cell: ({ row }) => h(Badge, { variant: getPlacementStatusVariant(row.original.status) }, () => getPlacementStatusLabel(row.original.status))
  },
  {
    id: 'actions',
    header: t('schoolPlacement.placements.columns.actions'),
    cell: ({ row }) => {
      if (!canFinalize.value || !isSelectable(row.original)) return null;
      return h('div', { class: 'flex gap-2' }, [
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPlacement.placements.finalize.finalizeThis'),
          disabled: isProcessing.value,
          onClick: () => handleFinalizeOne(row.original)
        }, () => h(CheckCircle, { class: 'w-4 h-4 text-teal-600' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPlacement.placements.finalize.title')"
      :subtitle="t('schoolPlacement.placements.finalize.subtitle')"
      :icon="GraduationCap"
    >
      <template #action>
        <div class="flex gap-2">
          <span v-if="canFinalize && selection.limitReached.value" class="self-center text-xs text-slate-600">{{ t('ui.bulk.limitReached', { max: BULK_MAX_ITEMS }) }}</span>
          <Button
            v-if="canFinalize"
            variant="navy"
            :disabled="selectedIds.length === 0 || isProcessing"
            @click="handleFinalizeSelected"
          >
            <CheckCheck class="w-4 h-4 " /> {{ t('schoolPlacement.placements.finalize.finalizeSelected', { count: selectedIds.length }) }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <BaseTable
      :columns="columns"
      :data="placements"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    >
      <template #toolbar>
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            :academic-years="filterOptions?.data?.academic_years || []"
            :periods="filterOptions?.data?.internship_periods || []"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="filters.internship_period_id"
            @update:period-id="resetPage"
          />

          <Input
            v-model="filters.search"
            :placeholder="t('schoolPlacement.placements.finalize.searchPlaceholder')"
            @update:model-value="resetPage"
          />

          <Select
            :model-value="filters.status ?? 'all'"
            @update:model-value="(v) => { filters.status = v === 'all' ? undefined : String(v); resetPage(); }"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPlacement.placements.finalize.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.placements.finalize.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in FINALIZABLE_STATUS_OPTIONS" :key="st" :value="st">
                {{ getPlacementStatusLabel(st) }}
              </SelectItem>
            </SelectContent>
          </Select>

          <PlacementOptionSelect
            v-model="filters.company_id"
            kind="company"
            :placeholder="t('schoolPlacement.placements.finalize.companyPlaceholder')"
            @update:model-value="resetPage"
          />

          <PlacementOptionSelect
            v-model="filters.school_supervisor_id"
            kind="supervisor"
            :placeholder="t('schoolPlacement.placements.finalize.supervisorPlaceholder')"
            @update:model-value="resetPage"
          />

          <AsyncSelect
            v-model:search="majorSearch"
            :model-value="filters.major_id ?? null"
            :options="majorOptions"
            :loading="isFetchingMajors"
            :placeholder="t('schoolPlacement.placements.finalize.majorPlaceholder')"
            clearable
            @update:model-value="handleMajorChange"
          />

          <AsyncSelect
            v-model:search="classSearch"
            :model-value="filters.class_id ?? null"
            :options="classOptions"
            :loading="isFetchingClasses"
            :placeholder="t('schoolPlacement.placements.finalize.classPlaceholder')"
            clearable
            @update:model-value="(v) => { filters.class_id = v === null ? undefined : Number(v); resetPage(); }"
          />
        </FilterContainer>
      </template>
    </BaseTable>

    <BulkResultDialog
      v-model:open="showResult"
      :title="t('schoolPlacement.placements.finalize.result.title')"      :result="bulkResult"
    />
  </div>
</template>
