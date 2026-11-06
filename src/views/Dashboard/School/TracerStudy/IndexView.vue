<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTracerStudiesQuery, useTracerStudySummaryQuery } from '@/hooks/School/TracerStudy/tracerStudy.queries';
import { useExportTracerStudyMutation } from '@/hooks/School/TracerStudy/tracerStudy.mutations';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { usePagination } from '@/composables/Common/usePagination';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import { useAuthStore } from '@/stores/auth';
import ArchiveDownloadDialog from './_components/ArchiveDownloadDialog.vue';
import TracerSummaryPanel from './_components/TracerSummaryPanel.vue';
import { GraduationCap, Download, Archive, Loader2 } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import { ALUMNI_CAREER_STATUS_VARIANTS, CAREER_STATUS_OPTIONS } from '@/types/School/TracerStudy/tracerStudy';
import type {
  AlumniCareerStatus,
  TracerStudy,
  TracerStudyFilters,
  TracerStudySummaryFilters,
} from '@/types/School/TracerStudy/tracerStudy';

type TabKey = 'data' | 'summary';

const { t } = useI18n();
const authStore = useAuthStore();

const careerLabel = (status: AlumniCareerStatus) => t(`schoolPeople.tracerStudy.careerStatus.${status}`);

const canExport = computed(() => authStore.hasPermission('tracer-study:export'));
const canDownloadArchive = computed(() =>
  authStore.hasPermission('alumni-archive:read') ||
  authStore.hasPermission('alumni-archive:approve') ||
  authStore.hasPermission('certificates:read') ||
  authStore.isSuperAdmin
);

const activeTab = useTabQuery<TabKey>(() => ['data', 'summary']);
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();
const showArchiveDialog = ref(false);

const filters = ref<TracerStudyFilters>({
  search: '',
  academic_year_id: undefined,
  major_id: undefined,
  career_status: undefined,
  is_major_aligned: undefined,
});

const queryFilters = computed(() => {
  const f: TracerStudyFilters = { page: pageIndex.value, per_page: perPage.value };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.academic_year_id) f.academic_year_id = filters.value.academic_year_id;
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  if (filters.value.career_status) f.career_status = filters.value.career_status;
  if (filters.value.is_major_aligned) f.is_major_aligned = filters.value.is_major_aligned;
  return f;
});

const exportFilters = computed(() => {
  const { page: _page, per_page: _perPage, ...rest } = queryFilters.value;
  return rest;
});

const summaryFilters = computed<TracerStudySummaryFilters>(() => {
  const f: TracerStudySummaryFilters = {};
  if (filters.value.academic_year_id) f.academic_year_id = filters.value.academic_year_id;
  return f;
});

const { data, isLoading } = useTracerStudiesQuery(queryFilters);
const { data: summaryData, isLoading: isSummaryLoading } = useTracerStudySummaryQuery(summaryFilters);
const canReadPlacements = computed(() => authStore.hasPermission('placements:read'));
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
const { data: filterOptions } = canReadPlacements.value ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };
const { data: majorsData } = canReadClasses.value ? useSchoolMajorsListQuery() : { data: ref(undefined) };
const { mutate: exportTracer, isPending: isExporting } = useExportTracerStudyMutation();

const majorOptions = computed(() => majorsData.value?.data?.data || []);

/**
 * Tanpa pilihan "Semua": tahun ajaran langsung memakai tahun ajaran aktif, termasuk setelah reset.
 */
const activeYearId = computed(() => (filterOptions.value?.data?.academic_years ?? []).find((y) => y.is_active)?.id);
watch(activeYearId, (id) => {
  if (id !== undefined && filters.value.academic_year_id === undefined) filters.value.academic_year_id = id;
}, { immediate: true });

const hasActiveFilters = computed(() =>
  (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
  filters.value.academic_year_id !== activeYearId.value ||
  filters.value.major_id !== undefined ||
  filters.value.career_status !== undefined ||
  filters.value.is_major_aligned !== undefined
);

const handleResetFilters = () => {
  filters.value = {
    search: '',
    academic_year_id: activeYearId.value,
    major_id: undefined,
    career_status: undefined,
    is_major_aligned: undefined,
  };
  resetPagination();
};

const handleExport = () => {
  exportTracer(exportFilters.value);
};


const columns = computed<ColumnDef<TracerStudy>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPeople.shared.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'student',
    header: t('schoolPeople.tracerStudy.index.columns.alumni'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student?.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student?.student_number || '-')
    ])
  },
  {
    id: 'class',
    header: t('schoolPeople.tracerStudy.index.columns.classMajor'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm text-slate-700' }, row.original.student?.class_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student?.major_name || '-')
    ])
  },
  {
    id: 'academic_year',
    header: t('schoolPeople.tracerStudy.index.columns.academicYear'),
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, row.original.academic_year_name || '-')
  },
  {
    accessorKey: 'tracer_year',
    header: t('schoolPeople.tracerStudy.index.columns.tracerYear'),
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, row.original.tracer_year)
  },
  {
    accessorKey: 'career_status',
    header: t('schoolPeople.tracerStudy.index.columns.careerStatus'),
    cell: ({ row }) => h(Badge, {
      variant: ALUMNI_CAREER_STATUS_VARIANTS[row.original.career_status ?? 'Other']
    }, () => row.original.career_status ? careerLabel(row.original.career_status) : '-')
  },
  {
    id: 'institution',
    header: t('schoolPeople.tracerStudy.index.columns.institution'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm text-slate-700' }, row.original.institution_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.position_or_major || '-')
    ])
  },
  {
    accessorKey: 'is_major_aligned',
    header: t('schoolPeople.tracerStudy.index.columns.alignment'),
    cell: ({ row }) => h(Badge, {
      variant: row.original.is_major_aligned ? 'success' : 'outline'
    }, () => row.original.is_major_aligned ? t('schoolPeople.tracerStudy.index.alignedBadge') : t('schoolPeople.tracerStudy.index.notAlignedBadge'))
  },
  {
    id: 'waiting',
    header: t('schoolPeople.tracerStudy.index.columns.waiting'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' },
      row.original.waiting_period_months !== null ? t('schoolPeople.tracerStudy.months', { count: row.original.waiting_period_months }) : '-')
  },
  {
    id: 'submitted_at',
    header: t('schoolPeople.tracerStudy.index.columns.submittedAt'),
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, formatDate(row.original.submitted_at))
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPeople.tracerStudy.index.title')"
      :subtitle="t('schoolPeople.tracerStudy.index.subtitle')"
      :icon="GraduationCap"
    >
      <template #action>
        <div class="flex gap-2">
          <Button v-if="canDownloadArchive" variant="gradientNavy" @click="showArchiveDialog = true">
            <Archive class="w-4 h-4 " /> {{ t('schoolPeople.tracerStudy.index.downloadArchive') }}
          </Button>
          <Button v-if="canExport" variant="tealOutline" :disabled="isExporting" @click="handleExport">
            <Loader2 v-if="isExporting" class="w-4 h-4 mr-2 animate-spin" />
            <Download v-else class="w-4 h-4 " />
            {{ t('schoolPeople.tracerStudy.index.export') }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <div class="flex gap-2">
      <Button :variant="activeTab === 'data' ? 'navy' : 'outline'" @click="activeTab = 'data'">{{ t('schoolPeople.tracerStudy.index.tabData') }}</Button>
      <Button :variant="activeTab === 'summary' ? 'navy' : 'outline'" @click="activeTab = 'summary'">{{ t('schoolPeople.tracerStudy.index.tabSummary') }}</Button>
    </div>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div v-if="canReadPlacements" class="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        <Select
          :model-value="filters.academic_year_id ? String(filters.academic_year_id) : undefined"
          @update:model-value="(v) => { filters.academic_year_id = Number(v); resetPage(); }"
        >
          <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPeople.tracerStudy.index.academicYear')" /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="ay in filterOptions?.data?.academic_years || []" :key="ay.id" :value="String(ay.id)">
              {{ ay.name }}{{ ay.is_active ? ` ${t('schoolPeople.tracerStudy.index.activeSuffix')}` : '' }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div v-if="activeTab === 'data'" class="flex flex-col sm:flex-row gap-4 flex-wrap">
        <div class="flex-1 min-w-64">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolPeople.tracerStudy.index.searchPlaceholder')"
            class="w-full"
            @update:model-value="resetPage"
          />
        </div>

        <div v-if="canReadClasses" class="w-full sm:w-56">
          <Select
            :model-value="filters.major_id ? String(filters.major_id) : 'all'"
            @update:model-value="(v) => { filters.major_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPeople.tracerStudy.index.major')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.tracerStudy.index.allMajors') }}</SelectItem>
              <SelectItem v-for="m in majorOptions" :key="m.id" :value="String(m.id)">{{ m.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.career_status ?? 'all'"
            @update:model-value="(v) => { filters.career_status = v === 'all' ? undefined : (v as AlumniCareerStatus); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPeople.tracerStudy.index.careerStatus')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.tracerStudy.index.allCareerStatuses') }}</SelectItem>
              <SelectItem v-for="st in CAREER_STATUS_OPTIONS" :key="st" :value="st">{{ careerLabel(st) }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.is_major_aligned ?? 'all'"
            @update:model-value="(v) => { filters.is_major_aligned = v === 'all' ? undefined : (v === 'true' ? 'true' : 'false'); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPeople.tracerStudy.index.alignment')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.tracerStudy.index.allAlignments') }}</SelectItem>
              <SelectItem value="true">{{ t('schoolPeople.tracerStudy.index.aligned') }}</SelectItem>
              <SelectItem value="false">{{ t('schoolPeople.tracerStudy.index.notAligned') }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </FilterContainer>

    <BaseTable
      v-if="activeTab === 'data'"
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

    <TracerSummaryPanel
      v-else
      :summary="summaryData?.data"
      :is-loading="isSummaryLoading"
    />

    <ArchiveDownloadDialog
      v-model:open="showArchiveDialog"
      :filter-options="filterOptions?.data"
      :majors="majorOptions"
    />
  </div>
</template>
