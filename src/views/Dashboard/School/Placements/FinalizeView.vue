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
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { usePlacementsQuery, usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useFinalizePlacementMutation, useBatchFinalizePlacementMutation } from '@/hooks/School/Placements/placement.mutations';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { GraduationCap, CheckCheck, CheckCircle } from 'lucide-vue-next';
import { confirmDialog } from '@/lib/confirm';
import { useAuthStore } from '@/stores/auth';
import type { ColumnDef } from '@tanstack/vue-table';
import { FINALIZABLE_STATUS_OPTIONS } from '@/types/School/Placements/placement';
import type { Placement, PlacementFilters, PlacementStatus, BatchFinalizePlacementResult } from '@/types/School/Placements/placement';

const { t, te } = useI18n();
const authStore = useAuthStore();

const canFinalize = computed(() =>
  authStore.hasPermission('alumni-archive:update') ||
  authStore.hasPermission('alumni-archive:approve') ||
  authStore.hasPermission('placements:update')
);

const DEFAULT_STATUS: PlacementStatus = 'Active';

const pageIndex = ref(1);

const filters = ref<PlacementFilters>({
  page: 1,
  per_page: 10,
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
  const f: PlacementFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.status) f.status = filters.value.status;
  if (filters.value.company_id) f.company_id = filters.value.company_id;
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  if (filters.value.school_supervisor_id) f.school_supervisor_id = filters.value.school_supervisor_id;
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  if (filters.value.class_id) f.class_id = filters.value.class_id;
  return f;
});

const classQueryFilters = computed<Record<string, string | number>>(() => {
  const f: Record<string, string | number> = { per_page: 100 };
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  return f;
});

/**
 * Route Finalize juga terbuka untuk alumni-archive:*, jadi tiap query hanya dijalankan bila izinnya ada
 * (placements:read untuk placement, classes:read untuk jurusan dan kelas).
 */
const canReadPlacements = computed(() => authStore.hasPermission('placements:read'));
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));

const { data, isLoading } = usePlacementsQuery(queryFilters, canReadPlacements);
const { data: filterOptions } = usePlacementFilterOptionsQuery(canReadPlacements);
const { data: majorsData } = useSchoolMajorsListQuery(canReadClasses);
const { data: classesData } = useSchoolClassesQuery(classQueryFilters, canReadClasses);
const { mutate: finalizePlacement, isPending: isFinalizing } = useFinalizePlacementMutation();
const { mutate: batchFinalize, isPending: isBatchFinalizing } = useBatchFinalizePlacementMutation();

const isProcessing = computed(() => isFinalizing.value || isBatchFinalizing.value);

const placements = computed<Placement[]>(() => data.value?.data?.data || []);

const isSelectable = (placement: Placement) => placement.status !== 'Completed';

const selectedIds = ref<number[]>([]);
const batchResult = ref<BatchFinalizePlacementResult | null>(null);
const showResult = ref(false);

const pageSelectableIds = computed(() => placements.value.filter(isSelectable).map((p) => p.id));
const allPageSelected = computed(
  () => pageSelectableIds.value.length > 0 && pageSelectableIds.value.every((id) => selectedIds.value.includes(id))
);
const somePageSelected = computed(
  () => !allPageSelected.value && pageSelectableIds.value.some((id) => selectedIds.value.includes(id))
);

const toggleOne = (id: number) => {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((item) => item !== id)
    : [...selectedIds.value, id];
};

const toggleAllOnPage = () => {
  if (allPageSelected.value) {
    selectedIds.value = selectedIds.value.filter((id) => !pageSelectableIds.value.includes(id));
  } else {
    const merged = new Set([...selectedIds.value, ...pageSelectableIds.value]);
    selectedIds.value = Array.from(merged);
  }
};

const clearSelection = () => {
  selectedIds.value = [];
};

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    filters.value.status !== DEFAULT_STATUS ||
    filters.value.company_id !== undefined ||
    filters.value.internship_period_id !== undefined ||
    filters.value.school_supervisor_id !== undefined ||
    filters.value.major_id !== undefined ||
    filters.value.class_id !== undefined ||
    academicYearId.value !== undefined
  );
});

const handleResetFilters = () => {
  filters.value = {
    page: 1,
    per_page: filters.value.per_page || 10,
    search: '',
    status: DEFAULT_STATUS,
    company_id: undefined,
    internship_period_id: undefined,
    school_supervisor_id: undefined,
    major_id: undefined,
    class_id: undefined
  };
  academicYearId.value = undefined;
  pageIndex.value = 1;
};

const resetPage = () => {
  filters.value.page = 1;
  pageIndex.value = 1;
};

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};

const handlePerPageChange = (newPerPage: number) => {
  filters.value.per_page = newPerPage;
  filters.value.page = 1;
  pageIndex.value = 1;
};

const handleMajorChange = (value: unknown) => {
  filters.value.major_id = value === 'all' ? undefined : Number(value);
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
    title: t('schoolPlacement.placements.finalize.confirmBatch.title'),
    message: t('schoolPlacement.placements.finalize.confirmBatch.message', {
      count: selectedIds.value.length,
      effect: t('schoolPlacement.placements.finalize.effect')
    }),
    confirmText: t('schoolPlacement.placements.finalize.confirmBatch.confirmText'),
    variant: 'navy'
  });
  if (!confirmed) return;
  batchFinalize(
    { placementIds: selectedIds.value },
    {
      onSuccess: (res) => {
        batchResult.value = res.data;
        showResult.value = true;
        clearSelection();
      }
    }
  );
};

const skippedEntries = computed(() => Object.entries(batchResult.value?.skipped ?? {}));

const getStatusVariant = (status: PlacementStatus): BadgeVariants['variant'] => {
  switch (status) {
    case 'Active': return 'success';
    case 'Pending': return 'warning';
    case 'Completed': return 'teal';
    case 'Cancelled': return 'destructive';
    case 'Dropped': return 'outline';
    case 'Draft':
    default: return 'secondary';
  }
};

const getStatusLabel = (status: PlacementStatus) => {
  const key = `companyOps.allocations.status.${status}`;
  return te(key) ? t(key) : status;
};

const getPlacementLocation = (placement: Placement) => {
  switch (placement.placement_type) {
    case 'Industry':
      return {
        title: placement.company?.name || '-',
        subtitle: placement.company_branch?.name
          ? t('schoolPlacement.placements.location.branch', { name: placement.company_branch.name })
          : t('schoolPlacement.placements.location.industry')
      };
    case 'Entrepreneurship':
      return {
        title: t('schoolPlacement.placements.location.entrepreneurshipTitle'),
        subtitle: t('schoolPlacement.placements.location.entrepreneurshipSubtitle')
      };
    case 'School':
      return {
        title: placement.school_name || t('schoolPlacement.placements.location.schoolTitle'),
        subtitle: t('schoolPlacement.placements.location.schoolSubtitle')
      };
    default:
      return { title: placement.company?.name || '-', subtitle: '' };
  }
};

const getDurationDays = (start: string | null, end: string | null) => {
  if (!start || !end) return null;
  const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1;
  return diff > 0 ? diff : null;
};

const columns = computed<ColumnDef<Placement>[]>(() => [
  {
    id: 'select',
    header: () => h('input', {
      type: 'checkbox',
      class: 'size-4 accent-teal-600 cursor-pointer',
      title: t('schoolPlacement.placements.finalize.selectAll'),
      checked: allPageSelected.value,
      indeterminate: somePageSelected.value,
      disabled: pageSelectableIds.value.length === 0 || isProcessing.value,
      onChange: toggleAllOnPage
    }),
    cell: ({ row }) => h('input', {
      type: 'checkbox',
      class: 'size-4 accent-teal-600 cursor-pointer',
      checked: selectedIds.value.includes(row.original.id),
      disabled: !isSelectable(row.original) || isProcessing.value,
      onChange: () => toggleOne(row.original.id)
    })
  },
  {
    id: 'student',
    header: t('schoolPlacement.placements.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student?.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, [
        row.original.student?.student_number || '-',
        row.original.student?.class?.name ? ` - ${row.original.student.class.name}` : ''
      ].join(''))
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
    cell: ({ row }) => h(Badge, {
      variant: getStatusVariant(row.original.status),
      class: row.original.status === 'Dropped' ? 'border-red-300 text-red-600' : undefined
    }, () => getStatusLabel(row.original.status))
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

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AcademicPeriodFilter
        :academic-years="filterOptions?.data?.academic_years || []"
        :periods="filterOptions?.data?.internship_periods || []"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="filters.internship_period_id"
        @update:period-id="resetPage"
      />

      <div class="flex flex-col sm:flex-row gap-4 flex-wrap">
        <div class="flex-1 min-w-64">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolPlacement.placements.finalize.searchPlaceholder')"
            class="w-full"
            @update:model-value="resetPage"
          />
        </div>

        <div class="w-full sm:w-48">
          <Select
            :model-value="filters.status ?? 'all'"
            @update:model-value="(v) => { filters.status = v === 'all' ? undefined : String(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.placements.finalize.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.placements.finalize.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in FINALIZABLE_STATUS_OPTIONS" :key="st" :value="st">
                {{ getStatusLabel(st) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.company_id ? String(filters.company_id) : 'all'"
            @update:model-value="(v) => { filters.company_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.placements.finalize.companyPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.placements.finalize.allCompanies') }}</SelectItem>
              <SelectItem v-for="cmp in filterOptions?.data?.companies || []" :key="cmp.id" :value="String(cmp.id)">
                {{ cmp.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.school_supervisor_id ? String(filters.school_supervisor_id) : 'all'"
            @update:model-value="(v) => { filters.school_supervisor_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.placements.finalize.supervisorPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.placements.finalize.allSupervisors') }}</SelectItem>
              <SelectItem v-for="sv in filterOptions?.data?.supervisors || []" :key="sv.id" :value="String(sv.id)">
                {{ sv.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.major_id ? String(filters.major_id) : 'all'"
            @update:model-value="handleMajorChange"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.placements.finalize.majorPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.placements.finalize.allMajors') }}</SelectItem>
              <SelectItem v-for="mj in majorsData?.data?.data || []" :key="mj.id" :value="String(mj.id)">
                {{ mj.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.class_id ? String(filters.class_id) : 'all'"
            @update:model-value="(v) => { filters.class_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.placements.finalize.classPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.placements.finalize.allClasses') }}</SelectItem>
              <SelectItem v-for="cls in classesData?.data?.data || []" :key="cls.id" :value="String(cls.id)">
                {{ cls.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="placements"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="filters.per_page || 10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />

    <Dialog :open="showResult" @update:open="showResult = $event">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{{ t('schoolPlacement.placements.finalize.result.title') }}</DialogTitle>
          <DialogDescription>
            {{ t('schoolPlacement.placements.finalize.result.summary', { finalized: batchResult?.total_finalized ?? 0, requested: batchResult?.total_requested ?? 0 }) }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="skippedEntries.length > 0" class="space-y-2 py-2">
          <p class="text-sm font-semibold text-navy-internity">{{ t('schoolPlacement.placements.finalize.result.skipped', { count: skippedEntries.length }) }}</p>
          <ul class="space-y-1 text-sm text-slate-600 max-h-60 overflow-y-auto">
            <li v-for="[id, reason] in skippedEntries" :key="id">
              {{ t('schoolPlacement.placements.finalize.result.item', { id, reason }) }}
            </li>
          </ul>
        </div>

        <div class="flex justify-end mt-4">
          <Button variant="navy" @click="showResult = false">{{ t('schoolPlacement.placements.finalize.result.close') }}</Button>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>
