<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { formatClock, formatDateLong } from '@/lib/date';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { useBulkSelection } from '@/composables/Common/useBulkSelection';
import { confirmThen } from '@/lib/confirm';
import PageHeader from '@/components/shared/PageHeader.vue';
import BulkActionBar from '@/components/shared/BulkActionBar.vue';
import BulkResultDialog from '@/components/shared/BulkResultDialog.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import PlacementFilter from '@/components/shared/PlacementFilter.vue';
import { useOwnActivePlacementsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import type { ActivePlacementOption } from '@/hooks/Student/Placements/ownPlacement.queries';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useStudentDailyReportsQuery } from '@/hooks/Student/DailyReports/dailyReport.queries';
import { useDeleteStudentDailyReportMutation, useExportStudentDailyReportsPdfMutation } from '@/hooks/Student/DailyReports/dailyReport.mutations';
import { useExportDailyReportsZipMutation } from '@/hooks/School/Reports/DailyReports/dailyReport.mutations';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import VerifyDailyReportDialog from './_components/VerifyDailyReportDialog.vue';
import ExportDailyReportDialog from '@/views/Dashboard/School/Reports/DailyReports/_components/ExportDailyReportDialog.vue';
import {
  getDailyReportStatusVariant,
} from '@/lib/display';
import { BookOpen, Download, FileDown, FolderArchive, Loader2, Plus, Eye, Edit, Trash2, CheckCircle, Paperclip } from '@lucide/vue';
import { DAILY_REPORT_STATUS_OPTIONS } from '@/types/Student/DailyReports/dailyReport';
import type { DailyReport, DailyReportExportPdfParams, DailyReportFilters, DailyReportStatus } from '@/types/Student/DailyReports/dailyReport';
import type { DailyReportFilters as DailyReportExportFilters } from '@/types/School/Reports/DailyReports/dailyReport';
import type { BulkResult } from '@/types/api';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const isStudent = computed(() => authStore.hasRoleType('Student'));
const canCreate = computed(() => authStore.hasPermission('daily-reports:create'));
const canUpdate = computed(() => authStore.hasPermission('daily-reports:update'));
const canDelete = computed(() => authStore.hasPermission('daily-reports:delete'));
const canVerify = computed(() => authStore.hasPermission('validate-daily-reports:approve'));

const canExport = computed(() => authStore.hasPermission('daily-reports:read'));
const canExportPdf = computed(() => isStudent.value && authStore.hasPermission('daily-reports:export'));
const showExport = ref(false);

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const academicYearId = ref<number | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const placementId = ref<number | undefined>(undefined);
const status = ref<DailyReportStatus | undefined>(undefined);
const startDate = ref('');
const endDate = ref('');

const isDateRangeValid = computed(() => !startDate.value || !endDate.value || endDate.value >= startDate.value);
const dateRangeError = computed(() => (isDateRangeValid.value ? '' : t('studentJournal.dailyReports.index.dateRangeError')));

const queryFilters = computed<DailyReportFilters>(() => {
  const f: DailyReportFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (periodId.value) f.internship_period_id = periodId.value;
  if (placementId.value) f.internship_placement_id = placementId.value;
  if (status.value) f.status = status.value;
  if (isDateRangeValid.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

const exportFilters = computed<DailyReportExportFilters>(() => {
  const f: DailyReportExportFilters = {};
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (periodId.value) f.internship_period_id = periodId.value;
  if (status.value) f.report_status = status.value;
  if (isDateRangeValid.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

const pdfParams = computed<DailyReportExportPdfParams>(() => {
  const f: DailyReportExportPdfParams = {};
  if (placementId.value) f.internship_placement_id = placementId.value;
  if (isDateRangeValid.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

const { mutate: downloadZip, isPending: isDownloadingZip } = useExportDailyReportsZipMutation();
const { mutate: exportPdf, isPending: isExportingPdf } = useExportStudentDailyReportsPdfMutation();

const { data, isLoading } = useStudentDailyReportsQuery(queryFilters);
const { mutate: deleteReport, isPending: isDeleting } = useDeleteStudentDailyReportMutation();

const canReadPlacementOptions = computed(() => authStore.hasPermission('placements:read'));
const { data: placementOptions } = canReadPlacementOptions.value ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };
const academicYears = computed(() => placementOptions.value?.data?.academic_years ?? []);
const periods = computed(() => placementOptions.value?.data?.internship_periods ?? []);

const { options: ownPlacementOptions } = canReadPlacementOptions.value ? useOwnActivePlacementsQuery() : { options: computed(() => []) };
const showPlacementFilter = computed(() => isStudent.value && ownPlacementOptions.value.length > 1);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' ||
  placementId.value !== undefined ||
  status.value !== undefined ||
  startDate.value !== '' ||
  endDate.value !== ''
);

watch(debouncedSearch, resetPage);

const handleResetFilters = () => {
  search.value = '';
  academicYearId.value = undefined;
  periodId.value = undefined;
  placementId.value = undefined;
  status.value = undefined;
  startDate.value = '';
  endDate.value = '';
  resetPage();
};

const showVerifyDialog = ref(false);
const selectedReport = ref<DailyReport | null>(null);

const openDetail = (report: DailyReport) => {
  router.push({ name: 'student.daily-reports.detail', params: { id: report.id } });
};

const reports = computed<DailyReport[]>(() => data.value?.data?.data ?? []);
const selection = useBulkSelection();
const { selectedIds } = selection;
const isSelectableReport = (report: DailyReport) => report.report_status === 'Submitted';
const selectableIds = computed(() => reports.value.filter(isSelectableReport).map((r) => r.id));
const allSelected = computed(() => selectableIds.value.length > 0 && selectableIds.value.every(selection.isSelected));
const someSelected = computed(() => !allSelected.value && selectableIds.value.some(selection.isSelected));
const isBulkVerify = ref(false);
const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

watch(queryFilters, selection.clear);

const openVerify = (report: DailyReport) => {
  selectedReport.value = report;
  isBulkVerify.value = false;
  showVerifyDialog.value = true;
};

const openBulkVerify = () => {
  isBulkVerify.value = true;
  showVerifyDialog.value = true;
};

const handleVerified = (result: BulkResult | null) => {
  selection.clear();
  if (result && result.skipped.length > 0) {
    bulkResult.value = result;
    showResult.value = true;
  }
};

const handleDelete = (report: DailyReport) => {
  confirmThen({
    title: t('studentJournal.dailyReports.index.deleteTitle'),
    message: t('studentJournal.dailyReports.index.deleteMessage', { date: formatDateLong(report.report_date) })
  }, () => deleteReport(report.id));
};

const { options: completedPlacements } = canReadPlacementOptions.value
  ? useOwnActivePlacementsQuery(['Completed'])
  : { options: computed<ActivePlacementOption[]>(() => []) };
const isLocked = (report: DailyReport) =>
  report.report_status === 'Approved' || completedPlacements.value.some((option) => option.placementId === report.internship_placement_id);

const isOwnReport = (report: DailyReport) => !!report.nis && report.nis === authStore.user?.profile?.nis;
const canModify = (report: DailyReport) =>
  !isLocked(report) && (authStore.hasPermission('daily-reports:scope-school') || isOwnReport(report));
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('studentJournal.dailyReports.index.title')"
      :subtitle="isStudent ? t('studentJournal.dailyReports.index.subtitleStudent') : t('studentJournal.dailyReports.index.subtitleStaff')"
      :icon="BookOpen"
    >
      <template #action>
        <div class="flex flex-wrap gap-2">
          <Button v-if="canCreate && isStudent" variant="navy" @click="router.push({ name: 'student.daily-reports.create' })">
            <Plus class="w-4 h-4" /> {{ t('studentJournal.dailyReports.index.write') }}
          </Button>
          <Button v-if="canExport" variant="gradientTeal" :disabled="isDownloadingZip" @click="downloadZip(exportFilters)">
            <Loader2 v-if="isDownloadingZip" class="w-4 h-4 animate-spin" />
            <FolderArchive v-else class="w-4 h-4" />
            {{ t('studentJournal.dailyReports.index.downloadZip') }}
          </Button>
          <Button v-if="canExport" variant="gradientTeal" @click="showExport = true">
            <Download class="w-4 h-4" /> {{ t('studentJournal.dailyReports.index.export') }}
          </Button>
          <Button v-if="canExportPdf" variant="gradientTeal" :disabled="isExportingPdf" @click="exportPdf(pdfParams)">
            <Loader2 v-if="isExportingPdf" class="w-4 h-4 animate-spin" />
            <FileDown v-else class="w-4 h-4" />
            {{ t('studentJournal.dailyReports.index.exportPdf') }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <BulkActionBar v-if="canVerify" :count="selectedIds.length" :limit-reached="selection.limitReached.value" @clear="selection.clear">
      <Button variant="navy" @click="openBulkVerify">
        <CheckCircle class="w-4 h-4" /> {{ t('studentJournal.dailyReports.index.verifySelected') }}
      </Button>
    </BulkActionBar>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            v-if="canReadPlacementOptions && (academicYears.length || periods.length)"
            :academic-years="academicYears"
            :periods="periods"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="periodId"
            @update:period-id="resetPage"
          />

          <PlacementFilter
            v-if="showPlacementFilter"
            :options="ownPlacementOptions"
            v-model:placement-id="placementId"
            @update:placement-id="resetPage"
          />

          <Input v-model="search" :placeholder="isStudent ? t('studentJournal.dailyReports.index.searchStudent') : t('studentJournal.dailyReports.index.searchStaff')" />

          <Select
            :model-value="status ?? 'all'"
            @update:model-value="(v) => { status = v === 'all' ? undefined : (v as DailyReportStatus); resetPage(); }"
          >
            <SelectTrigger><SelectValue :placeholder="t('studentJournal.dailyReports.index.statusPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('studentJournal.dailyReports.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in DAILY_REPORT_STATUS_OPTIONS" :key="st" :value="st">{{ t(`studentJournal.dailyReports.status.${st}`) }}</SelectItem>
            </SelectContent>
          </Select>

          <div>
            <label class="text-xs font-medium text-slate-600" for="daily-report-start-date">{{ t('studentJournal.dailyReports.index.startDate') }}</label>
            <DateInput id="daily-report-start-date" v-model="startDate" @update:model-value="resetPage" />
          </div>
          <div>
            <label class="text-xs font-medium text-slate-600" for="daily-report-end-date">{{ t('studentJournal.dailyReports.index.endDate') }}</label>
            <DateInput id="daily-report-end-date" v-model="endDate" :min="startDate || undefined" @update:model-value="resetPage" />
          </div>
          <template #messages>
            <p v-if="dateRangeError" class="text-xs text-red-600">{{ dateRangeError }}</p>
          </template>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead v-if="canVerify" class="w-10 text-center">
                <input
                  type="checkbox"
                  class="size-4 cursor-pointer rounded border-slate-300 text-teal-600 focus:ring-teal-500 disabled:cursor-not-allowed disabled:opacity-40"
                  :checked="allSelected"
                  :indeterminate="someSelected"
                  :disabled="selectableIds.length === 0"
                  :title="t('studentJournal.dailyReports.index.selectAllPending')"
                  @change="selection.toggleAll(selectableIds)"
                />
              </TableHead>
              <TableHead class="text-center">{{ t('studentJournal.dailyReports.index.columns.no') }}</TableHead>
              <TableHead>{{ t('studentJournal.dailyReports.index.columns.date') }}</TableHead>
              <TableHead v-if="!isStudent">{{ t('studentJournal.dailyReports.index.columns.student') }}</TableHead>
              <TableHead>{{ t('studentJournal.dailyReports.index.columns.description') }}</TableHead>
              <TableHead>{{ t('studentJournal.dailyReports.index.columns.attachments') }}</TableHead>
              <TableHead>{{ t('studentJournal.dailyReports.index.columns.status') }}</TableHead>
              <TableHead>{{ t('studentJournal.dailyReports.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="reports.length">
              <TableRow v-for="(row, idx) in reports" :key="row.id">
                <TableCell v-if="canVerify" class="text-center">
                  <input
                    v-if="isSelectableReport(row)"
                    type="checkbox"
                    class="size-4 cursor-pointer rounded border-slate-300 text-teal-600 focus:ring-teal-500 disabled:cursor-not-allowed disabled:opacity-40"
                    :checked="selection.isSelected(row.id)"
                    :disabled="!selection.canSelect(row.id)"
                    @change="selection.toggle(row.id)"
                  />
                </TableCell>
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="whitespace-nowrap text-sm font-semibold text-navy-internity">{{ formatDateLong(row.report_date) }}</span>
                    <span class="text-xs text-slate-500">{{ formatClock(row.start_time) }} - {{ formatClock(row.end_time) }}</span>
                  </div>
                </TableCell>
                <TableCell v-if="!isStudent">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-bold text-navy-internity">{{ row.student_name || '-' }}</span>
                    <span v-if="row.nis" class="flex gap-1.5 text-xs">
                      <span class="text-slate-400">{{ t('ui.studentIdentity.nis') }}</span>
                      <span class="text-slate-600">{{ row.nis }}</span>
                    </span>
                    <span v-if="row.class_name" class="flex gap-1.5 text-xs">
                      <span class="text-slate-400">{{ t('ui.studentIdentity.class') }}</span>
                      <span class="text-slate-600">{{ row.class_name }}</span>
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <p class="line-clamp-2 max-w-sm text-sm text-slate-600">{{ row.work_description || '-' }}</p>
                </TableCell>
                <TableCell>
                  <span v-if="row.attachments.length" class="flex items-center gap-1 text-sm text-slate-600">
                    <Paperclip class="w-3.5 h-3.5" /> {{ row.attachments.length }}
                  </span>
                  <span v-else class="text-sm text-slate-400">-</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="getDailyReportStatusVariant(row.report_status)">
                    {{ row.report_status ? t(`studentJournal.dailyReports.status.${row.report_status}`) : '-' }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('studentJournal.dailyReports.index.actions.detail')"
                      @click="openDetail(row)"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canVerify && row.report_status === 'Submitted'"
                      variant="outline"
                      size="icon"
                      :title="t('studentJournal.dailyReports.index.actions.verify')"
                      @click="openVerify(row)"
                    >
                      <CheckCircle class="w-4 h-4 text-teal-600" />
                    </Button>
                    <Button
                      v-if="canUpdate && canModify(row)"
                      variant="outline"
                      size="icon"
                      :title="t('studentJournal.dailyReports.index.actions.edit')"
                      @click="router.push({ name: 'student.daily-reports.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete && canModify(row)"
                      variant="destructive"
                      size="icon"
                      :title="t('studentJournal.dailyReports.index.actions.delete')"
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

    <VerifyDailyReportDialog
      v-if="canVerify"
      v-model:open="showVerifyDialog"
      :report="selectedReport"
      :bulk-ids="isBulkVerify ? selectedIds : []"
      @verified="handleVerified"
    />
    <BulkResultDialog
      v-model:open="showResult"
      :title="t('ui.bulk.verifyResultTitle')"
      :result="bulkResult"
    />
    <ExportDailyReportDialog v-if="canExport" v-model:open="showExport" :filters="exportFilters" />
  </div>
</template>
