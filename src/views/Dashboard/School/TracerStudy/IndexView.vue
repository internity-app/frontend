<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { ref, computed, toRef, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  useTracerStudiesQuery,
  useTracerStudyFilterOptionsQuery,
  useTracerStudySummaryQuery,
} from '@/hooks/School/TracerStudy/tracerStudy.queries';
import { useExportTracerStudyMutation } from '@/hooks/School/TracerStudy/tracerStudy.mutations';
import { usePagination } from '@/composables/Common/usePagination';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import { useAuthStore } from '@/lib/stores/auth';
import ArchiveDownloadDialog from './_components/ArchiveDownloadDialog.vue';
import TracerSummaryPanel from './_components/TracerSummaryPanel.vue';
import { GraduationCap, Download, Archive, Loader2, List, ChartPie } from '@lucide/vue';
import PageTabs from '@/components/shared/PageTabs.vue';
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
const tabs = computed(() => [
  { key: 'data' as const, label: t('schoolPeople.tracerStudy.index.tabData'), icon: List },
  { key: 'summary' as const, label: t('schoolPeople.tracerStudy.index.tabSummary'), icon: ChartPie },
]);
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();
const showArchiveDialog = ref(false);

const filters = ref<TracerStudyFilters>({
  search: '',
  academic_year_id: undefined,
  tracer_year: undefined,
  major_id: undefined,
  career_status: undefined,
  is_major_aligned: undefined,
});

const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);
watch(debouncedSearch, resetPage);

const queryFilters = computed(() => {
  const f: TracerStudyFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.academic_year_id) f.academic_year_id = filters.value.academic_year_id;
  if (filters.value.tracer_year) f.tracer_year = filters.value.tracer_year;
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
  if (filters.value.tracer_year) f.tracer_year = filters.value.tracer_year;
  return f;
});

const isDataTab = computed(() => activeTab.value === 'data');
const isSummaryTab = computed(() => activeTab.value === 'summary');

const { data, isLoading } = useTracerStudiesQuery(queryFilters, isDataTab);
const items = computed<TracerStudy[]>(() => data.value?.data?.data ?? []);
const { data: summaryData, isLoading: isSummaryLoading } = useTracerStudySummaryQuery(summaryFilters, isSummaryTab);
const { data: filterOptions } = useTracerStudyFilterOptionsQuery();
const { mutate: exportTracer, isPending: isExporting } = useExportTracerStudyMutation();

const academicYearOptions = computed(() => filterOptions.value?.data?.academic_years ?? []);
const tracerYearOptions = computed(() => filterOptions.value?.data?.tracer_years ?? []);
const majorOptions = computed(() => filterOptions.value?.data?.majors ?? []);

const hasActiveFilters = computed(() =>
  (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
  filters.value.academic_year_id !== undefined ||
  filters.value.tracer_year !== undefined ||
  filters.value.major_id !== undefined ||
  filters.value.career_status !== undefined ||
  filters.value.is_major_aligned !== undefined
);

const handleResetFilters = () => {
  filters.value = {
    search: '',
    academic_year_id: undefined,
    tracer_year: undefined,
    major_id: undefined,
    career_status: undefined,
    is_major_aligned: undefined,
  };
  resetPagination();
};

const handleExport = () => {
  exportTracer(exportFilters.value);
};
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
          <Button v-if="canDownloadArchive" variant="gradientTeal" @click="showArchiveDialog = true">
            <Archive class="w-4 h-4 " /> {{ t('schoolPeople.tracerStudy.index.downloadArchive') }}
          </Button>
          <Button v-if="canExport" variant="gradientTeal" :disabled="isExporting" @click="handleExport">
            <Loader2 v-if="isExporting" class="w-4 h-4 mr-2 animate-spin" />
            <Download v-else class="w-4 h-4 " />
            {{ t('schoolPeople.tracerStudy.index.export') }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <div class="rounded-2xl bg-white p-5 shadow-card">
      <PageTabs v-model="activeTab" :tabs="tabs" variant="pill" />
    </div>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <Select
        v-if="academicYearOptions.length"
        :model-value="filters.academic_year_id ? String(filters.academic_year_id) : 'all'"
        @update:model-value="(v) => { filters.academic_year_id = v === 'all' ? undefined : Number(v); resetPage(); }"
      >
        <SelectTrigger><SelectValue :placeholder="t('schoolPeople.tracerStudy.index.academicYear')" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{{ t('schoolPeople.tracerStudy.index.allAcademicYears') }}</SelectItem>
          <SelectItem v-for="ay in academicYearOptions" :key="ay.id" :value="String(ay.id)">
            {{ ay.name }}{{ ay.is_active ? ` ${t('schoolPeople.tracerStudy.index.activeSuffix')}` : '' }}
          </SelectItem>
        </SelectContent>
      </Select>

      <Select
        v-if="tracerYearOptions.length"
        :model-value="filters.tracer_year ? String(filters.tracer_year) : 'all'"
        @update:model-value="(v) => { filters.tracer_year = v === 'all' ? undefined : Number(v); resetPage(); }"
      >
        <SelectTrigger><SelectValue :placeholder="t('schoolPeople.tracerStudy.index.tracerYear')" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{{ t('schoolPeople.tracerStudy.index.allTracerYears') }}</SelectItem>
          <SelectItem v-for="year in tracerYearOptions" :key="year" :value="String(year)">
            {{ year }}
          </SelectItem>
        </SelectContent>
      </Select>

      <template v-if="activeTab === 'data'">
        <Input
          v-model="filters.search"
          :placeholder="t('schoolPeople.tracerStudy.index.searchPlaceholder')"
        />

        <Select
          v-if="majorOptions.length"
          :model-value="filters.major_id ? String(filters.major_id) : 'all'"
          @update:model-value="(v) => { filters.major_id = v === 'all' ? undefined : Number(v); resetPage(); }"
        >
          <SelectTrigger><SelectValue :placeholder="t('schoolPeople.tracerStudy.index.major')" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('schoolPeople.tracerStudy.index.allMajors') }}</SelectItem>
            <SelectItem v-for="m in majorOptions" :key="m.id" :value="String(m.id)">{{ m.name }}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          :model-value="filters.career_status ?? 'all'"
          @update:model-value="(v) => { filters.career_status = v === 'all' ? undefined : (v as AlumniCareerStatus); resetPage(); }"
        >
          <SelectTrigger><SelectValue :placeholder="t('schoolPeople.tracerStudy.index.careerStatus')" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('schoolPeople.tracerStudy.index.allCareerStatuses') }}</SelectItem>
            <SelectItem v-for="st in CAREER_STATUS_OPTIONS" :key="st" :value="st">{{ careerLabel(st) }}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          :model-value="filters.is_major_aligned ?? 'all'"
          @update:model-value="(v) => { filters.is_major_aligned = v === 'all' ? undefined : (v === 'true' ? 'true' : 'false'); resetPage(); }"
        >
          <SelectTrigger><SelectValue :placeholder="t('schoolPeople.tracerStudy.index.alignment')" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('schoolPeople.tracerStudy.index.allAlignments') }}</SelectItem>
            <SelectItem value="true">{{ t('schoolPeople.tracerStudy.index.aligned') }}</SelectItem>
            <SelectItem value="false">{{ t('schoolPeople.tracerStudy.index.notAligned') }}</SelectItem>
          </SelectContent>
        </Select>
      </template>
    </FilterContainer>

    <div v-if="activeTab === 'data'">
      <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
        <div class="overflow-hidden rounded-xl border border-slate-200">
          <Table :loading="isLoading">
            <TableHeader>
              <TableRow>
                <TableHead class="text-center">{{ t('schoolPeople.shared.no') }}</TableHead>
                <TableHead>{{ t('schoolPeople.tracerStudy.index.columns.alumni') }}</TableHead>
                <TableHead>{{ t('schoolPeople.tracerStudy.index.columns.classMajor') }}</TableHead>
                <TableHead>{{ t('schoolPeople.tracerStudy.index.columns.academicYear') }}</TableHead>
                <TableHead>{{ t('schoolPeople.tracerStudy.index.columns.tracerYear') }}</TableHead>
                <TableHead>{{ t('schoolPeople.tracerStudy.index.columns.careerStatus') }}</TableHead>
                <TableHead>{{ t('schoolPeople.tracerStudy.index.columns.institution') }}</TableHead>
                <TableHead>{{ t('schoolPeople.tracerStudy.index.columns.alignment') }}</TableHead>
                <TableHead>{{ t('schoolPeople.tracerStudy.index.columns.waiting') }}</TableHead>
                <TableHead>{{ t('schoolPeople.tracerStudy.index.columns.submittedAt') }}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-if="items.length">
                <TableRow v-for="(row, idx) in items" :key="row.id">
                  <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                  <TableCell>
                    <div class="flex flex-col">
                      <span class="font-bold text-navy-internity">{{ row.student?.full_name || '-' }}</span>
                      <span class="text-xs text-slate-500">{{ row.student?.student_number || '-' }}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div class="flex flex-col">
                      <span class="text-sm text-slate-700">{{ row.student?.class_name || '-' }}</span>
                      <span class="text-xs text-slate-500">{{ row.student?.major_name || '-' }}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span class="text-xs text-slate-600">{{ row.academic_year_name || '-' }}</span>
                  </TableCell>
                  <TableCell>
                    <span class="text-xs text-slate-600">{{ row.tracer_year }}</span>
                  </TableCell>
                  <TableCell>
                    <span v-if="row.conditions.length === 0" class="text-sm text-slate-500">-</span>
                    <div v-else class="flex flex-wrap gap-1">
                      <Badge
                        v-for="condition in row.conditions"
                        :key="condition.id"
                        :variant="ALUMNI_CAREER_STATUS_VARIANTS[condition.career_status]"
                      >
                        {{ careerLabel(condition.career_status) }}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span v-if="row.conditions.length === 0" class="text-sm text-slate-500">-</span>
                    <div v-else class="flex flex-col gap-1">
                      <div v-for="condition in row.conditions" :key="condition.id" class="flex flex-col">
                        <span class="text-sm text-slate-700">{{ condition.institution_name || '-' }}</span>
                        <span class="text-xs text-slate-500">{{ condition.position_or_major || '-' }}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span v-if="row.conditions.length === 0" class="text-sm text-slate-500">-</span>
                    <div v-else class="flex flex-col items-start gap-1">
                      <Badge v-for="condition in row.conditions" :key="condition.id" :variant="condition.is_major_aligned ? 'success' : 'secondary'">
                        {{ condition.is_major_aligned ? t('schoolPeople.tracerStudy.index.alignedBadge') : t('schoolPeople.tracerStudy.index.notAlignedBadge') }}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span class="text-sm text-slate-700">
                      {{ row.waiting_period_months !== null ? t('schoolPeople.tracerStudy.months', { count: row.waiting_period_months }) : '-' }}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span class="text-xs text-slate-600">{{ formatDate(row.submitted_at) }}</span>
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

    <div v-else>
      <TracerSummaryPanel
        :summary="summaryData?.data"
        :is-loading="isSummaryLoading"
      />
    </div>

    <ArchiveDownloadDialog
      v-model:open="showArchiveDialog"
      :filter-options="filterOptions?.data"
      :majors="majorOptions"
    />
  </div>
</template>
