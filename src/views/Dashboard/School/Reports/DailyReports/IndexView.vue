<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { toast } from '@/lib/toast';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PlacementOptionSelect from '@/components/ui/async-select/PlacementOptionSelect.vue';
import StudentOptionSelect from '@/components/ui/async-select/StudentOptionSelect.vue';
import { useDailyReportsQuery, useDailyReportFilterOptionsQuery } from '@/hooks/School/Reports/DailyReports/dailyReport.queries';
import { useExportDailyReportsMutation, useExportDailyReportsZipMutation } from '@/hooks/School/Reports/DailyReports/dailyReport.mutations';
import { useAuthStore } from '@/lib/stores/auth';
import { BookOpen, Eye, FolderArchive, Loader2 } from '@lucide/vue';
import { DAILY_REPORT_STATUS_OPTIONS } from '@/types/School/Reports/DailyReports/dailyReport';
import type { DailyReport, DailyReportFilters, DailyReportStatus } from '@/types/School/Reports/DailyReports/dailyReport';
import DailyReportDetailDialog from './_components/DailyReportDetailDialog.vue';
import ExportFormatMenu from '@/components/shared/ExportFormatMenu.vue';
import type { ReportExportFormat } from '@/types/api';
import {
  getDailyReportStatusVariant,
  getDailyReportPlacementLabel,
} from '@/lib/display';
import { formatClock, formatDateLong } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';

const { t, te } = useI18n();
const authStore = useAuthStore();
const canExport = computed(() => authStore.hasPermission('rekap-daily-reports:export')
  || authStore.hasPermission('daily-reports:read')
  || authStore.hasPermission('rekap-daily-reports:read'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const showDetailDialog = ref(false);
const selectedReport = ref<DailyReport | null>(null);

const filters = ref<DailyReportFilters>({
  search: '',
  academic_year_id: undefined,
  internship_period_id: undefined,
  major_id: undefined,
  class_id: undefined,
  student_id: undefined,
  company_id: undefined,
  school_supervisor_id: undefined,
  report_status: undefined,
  start_date: undefined,
  end_date: undefined,
});

const startDate = ref('');
const endDate = ref('');

watch([startDate, endDate], () => {
  if (startDate.value && endDate.value && endDate.value < startDate.value) {
    toast.error(t('schoolReports.dailyReports.dateRangeError'));
    filters.value.start_date = startDate.value || undefined;
    filters.value.end_date = undefined;
    resetPage();
    return;
  }
  filters.value.start_date = startDate.value || undefined;
  filters.value.end_date = endDate.value || undefined;
  resetPage();
});

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

const queryFilters = computed(() => {
  const f = filters.value;
  const q: DailyReportFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) q.search = debouncedSearch.value.trim();
  if (f.academic_year_id) q.academic_year_id = f.academic_year_id;
  if (f.internship_period_id) q.internship_period_id = f.internship_period_id;
  if (f.major_id) q.major_id = f.major_id;
  if (f.class_id) q.class_id = f.class_id;
  if (f.student_id) q.student_id = f.student_id;
  if (f.company_id) q.company_id = f.company_id;
  if (f.school_supervisor_id) q.school_supervisor_id = f.school_supervisor_id;
  if (f.report_status) q.report_status = f.report_status;
  if (f.start_date) q.start_date = f.start_date;
  if (f.end_date) q.end_date = f.end_date;
  return q;
});

const { mutate: downloadZip, isPending: isDownloadingZip } = useExportDailyReportsZipMutation();

const handleDownloadZip = () => {
  const { page: _page, per_page: _perPage, ...zipFilters } = queryFilters.value;
  downloadZip(zipFilters);
};

const optionParams = computed(() => (filters.value.major_id ? { major_id: filters.value.major_id } : {}));
const { data, isLoading } = useDailyReportsQuery(queryFilters);
const items = computed<DailyReport[]>(() => data.value?.data?.data ?? []);
const canReadFilterOptions = computed(() => authStore.hasPermission('rekap-daily-reports:read'));
const { data: filterOptions } = canReadFilterOptions.value ? useDailyReportFilterOptionsQuery(optionParams) : { data: ref(undefined) };

const visibleClasses = computed(() => filterOptions.value?.data?.classes || []);

const { mutate: exportReports, isPending: isExporting } = useExportDailyReportsMutation();

const handleExport = (format: ReportExportFormat) => {
  const { page: _page, per_page: _perPage, ...currentFilters } = queryFilters.value;
  exportReports({ ...currentFilters, format });
};

const hasActiveFilters = computed(() => {
  const f = filters.value;
  return (
    !!f.search?.trim() ||
    f.major_id !== undefined ||
    f.class_id !== undefined ||
    f.student_id !== undefined ||
    f.company_id !== undefined ||
    f.school_supervisor_id !== undefined ||
    f.report_status !== undefined ||
    !!startDate.value ||
    !!endDate.value
  );
});

const handleResetFilters = () => {
  filters.value = {
    search: '',
    academic_year_id: undefined,
    internship_period_id: undefined,
    major_id: undefined,
    class_id: undefined,
    student_id: undefined,
    company_id: undefined,
    school_supervisor_id: undefined,
    report_status: undefined,
    start_date: undefined,
    end_date: undefined,
  };
  startDate.value = '';
  endDate.value = '';
  resetPage();
};

watch(debouncedSearch, resetPage);

const openDetail = (report: DailyReport) => {
  selectedReport.value = report;
  showDetailDialog.value = true;
};

const statusLabel = (status: DailyReportStatus): string => {
  const key = `schoolReports.dailyReports.statusLabels.${status}`;
  return te(key) ? t(key) : status;
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolReports.dailyReports.title')"
      :subtitle="t('schoolReports.dailyReports.subtitle')"
      :icon="BookOpen"
    >
      <template #action>
        <Button v-if="canExport" variant="gradientTeal" :disabled="isDownloadingZip" @click="handleDownloadZip">
          <Loader2 v-if="isDownloadingZip" class="w-4 h-4 animate-spin" />
          <FolderArchive v-else class="w-4 h-4" />
          {{ t('schoolReports.dailyReports.downloadZip') }}
        </Button>
        <ExportFormatMenu v-if="canExport" :label="t('schoolReports.shared.export')" :loading="isExporting" @select="handleExport" />
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            :academic-years="filterOptions?.data?.academic_years || []"
            :periods="filterOptions?.data?.internship_periods || []"
            v-model:academic-year-id="filters.academic_year_id"
            v-model:period-id="filters.internship_period_id"
            @update:academic-year-id="resetPage"
            @update:period-id="resetPage"
          />

          <Input v-model="filters.search" :placeholder="t('schoolReports.dailyReports.searchPlaceholder')" />

          <Select
            :model-value="filters.major_id ? String(filters.major_id) : 'all'"
            @update:model-value="(v) => { filters.major_id = v === 'all' ? undefined : Number(v); filters.class_id = undefined; resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.shared.major')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allMajors') }}</SelectItem>
              <SelectItem v-for="m in filterOptions?.data?.majors || []" :key="m.id" :value="String(m.id)">
                {{ m.name }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Select
            :model-value="filters.class_id ? String(filters.class_id) : 'all'"
            @update:model-value="(v) => { filters.class_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.shared.class')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allClasses') }}</SelectItem>
              <SelectItem v-for="c in visibleClasses" :key="c.id" :value="String(c.id)">
                {{ c.name }}
              </SelectItem>
            </SelectContent>
          </Select>

          <StudentOptionSelect v-model="filters.student_id" :placeholder="t('schoolReports.shared.student')" @update:model-value="resetPage" />

          <PlacementOptionSelect
            v-model="filters.school_supervisor_id"
            kind="supervisor"
            :placeholder="t('schoolReports.shared.supervisor')"
            @update:model-value="resetPage"
          />

          <PlacementOptionSelect
            v-model="filters.company_id"
            kind="company"
            :placeholder="t('schoolReports.shared.company')"
            @update:model-value="resetPage"
          />

          <div>
            <label class="text-xs font-medium text-slate-600" for="daily-report-start-date">{{ t('schoolReports.dailyReports.startDate') }}</label>
            <DateInput id="daily-report-start-date" v-model="startDate" />
          </div>

          <div>
            <label class="text-xs font-medium text-slate-600" for="daily-report-end-date">{{ t('schoolReports.dailyReports.endDate') }}</label>
            <DateInput id="daily-report-end-date" v-model="endDate" :min="startDate || undefined" />
          </div>

          <Select
            :model-value="filters.report_status ?? 'all'"
            @update:model-value="(v) => { filters.report_status = v === 'all' ? undefined : (String(v) as DailyReportStatus); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.dailyReports.statusFilter')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.dailyReports.allStatus') }}</SelectItem>
              <SelectItem v-for="st in DAILY_REPORT_STATUS_OPTIONS" :key="st" :value="st">
                {{ statusLabel(st) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolReports.shared.no') }}</TableHead>
              <TableHead>{{ t('schoolReports.dailyReports.columns.date') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.student') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.class') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.placement') }}</TableHead>
              <TableHead>{{ t('schoolReports.dailyReports.columns.time') }}</TableHead>
              <TableHead>{{ t('schoolReports.dailyReports.columns.description') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.status') }}</TableHead>
              <TableHead>{{ t('schoolReports.dailyReports.columns.verified') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700 whitespace-nowrap">{{ formatDateLong(row.report_date) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.student_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.nis || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700">{{ row.class_name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm font-semibold text-navy-internity">{{ getDailyReportPlacementLabel(row) }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700 whitespace-nowrap">{{ formatClock(row.start_time) }} - {{ formatClock(row.end_time) }}</span>
                </TableCell>
                <TableCell>
                  <p class="text-sm text-slate-600 line-clamp-2 max-w-xs">{{ row.work_description || '-' }}</p>
                </TableCell>
                <TableCell>
                  <Badge :variant="getDailyReportStatusVariant(row.report_status)">
                    {{ row.report_status ? statusLabel(row.report_status) : '-' }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.verified_by ? 'success' : 'warning'">
                    {{ row.verified_by ? t('schoolReports.dailyReports.verified') : t('schoolReports.dailyReports.notYet') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('schoolReports.dailyReports.viewDetail')"
                      @click="openDetail(row)"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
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

    <DailyReportDetailDialog v-model:open="showDetailDialog" :report="selectedReport" />
  </div>
</template>
