<script setup lang="ts">
import { ref, computed } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import ExportFormatMenu from '@/components/shared/ExportFormatMenu.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import CompanyReportFilters from '../_components/CompanyReportFilters.vue';
import DailyReportDetailDialog from '@/views/Dashboard/School/Reports/DailyReports/_components/DailyReportDetailDialog.vue';
import {
  getDailyReportStatusVariant,
  getDailyReportPlacementLabel,
} from '@/lib/display';
import { formatClock, formatDateLong } from '@/lib/date';
import { useCompanyDailyReportsQuery } from '@/hooks/Company/Reports/DailyReports/dailyReport.queries';
import { useExportDailyReportsMutation, useExportDailyReportsZipMutation } from '@/hooks/School/Reports/DailyReports/dailyReport.mutations';
import { BookOpen, Eye, FolderArchive, Loader2 } from '@lucide/vue';
import type { DailyReport, DailyReportStatus, CompanyDailyReportFilters } from '@/types/Company/Reports/DailyReports/dailyReport';
import type { DailyReportFilters as SchoolDailyReportFilters } from '@/types/School/Reports/DailyReports/dailyReport';
import type { ReportExportFormat } from '@/types/api';

const { t, te } = useI18n();
const authStore = useAuthStore();
const canExport = computed(() => authStore.hasPermission('rekap-daily-reports:export'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const showDetailDialog = ref(false);
const selectedReport = ref<DailyReport | null>(null);

const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const academicYearId = ref<number | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const reportStatus = ref<DailyReportStatus | undefined>(undefined);
const startDate = ref('');
const endDate = ref('');

const isDateRangeValid = computed(() => !startDate.value || !endDate.value || endDate.value >= startDate.value);

const exportFilters = computed<SchoolDailyReportFilters>(() => {
  const f: SchoolDailyReportFilters = {};
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (academicYearId.value) f.academic_year_id = academicYearId.value;
  if (periodId.value) f.internship_period_id = periodId.value;
  if (reportStatus.value) f.report_status = reportStatus.value;
  if (isDateRangeValid.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

const queryFilters = computed<CompanyDailyReportFilters>(() => ({
  ...exportFilters.value,
  page: pageIndex.value,
  per_page: perPage.value,
}));

const { mutate: exportReports, isPending: isExporting } = useExportDailyReportsMutation();
const { mutate: downloadZip, isPending: isDownloadingZip } = useExportDailyReportsZipMutation();

const handleExport = (format: ReportExportFormat) => {
  exportReports({ ...exportFilters.value, format });
};

const handleDownloadZip = () => {
  downloadZip(exportFilters.value);
};

const { data, isLoading } = useCompanyDailyReportsQuery(queryFilters);
const items = computed<DailyReport[]>(() => data.value?.data?.data ?? []);

const openDetail = (report: DailyReport) => {
  selectedReport.value = report;
  showDetailDialog.value = true;
};

const statusLabel = (value: string) =>
  te(`companyAdmin.reports.dailyReports.status.${value}`) ? t(`companyAdmin.reports.dailyReports.status.${value}`) : value;
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyAdmin.reports.dailyReports.title')"
      :subtitle="t('companyAdmin.reports.dailyReports.subtitle')"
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
        <CompanyReportFilters
          v-model:search="search"
          v-model:academic-year-id="academicYearId"
          v-model:period-id="periodId"
          v-model:report-status="reportStatus"
          v-model:start-date="startDate"
          v-model:end-date="endDate"
          :search-placeholder="t('companyAdmin.reports.dailyReports.searchPlaceholder')"
          show-status
          @change="resetPage"
        />
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('companyAdmin.reports.columns.no') }}</TableHead>
              <TableHead>{{ t('companyAdmin.reports.columns.date') }}</TableHead>
              <TableHead>{{ t('companyAdmin.reports.columns.student') }}</TableHead>
              <TableHead>{{ t('companyAdmin.reports.columns.placement') }}</TableHead>
              <TableHead>{{ t('companyAdmin.reports.columns.time') }}</TableHead>
              <TableHead>{{ t('companyAdmin.reports.columns.description') }}</TableHead>
              <TableHead>{{ t('companyAdmin.reports.columns.status') }}</TableHead>
              <TableHead>{{ t('companyAdmin.reports.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="whitespace-nowrap text-sm text-slate-700">{{ formatDateLong(row.report_date) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.student_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.nis || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm font-semibold text-navy-internity">{{ getDailyReportPlacementLabel(row) }}</span>
                </TableCell>
                <TableCell>
                  <span class="whitespace-nowrap text-sm text-slate-700">{{ formatClock(row.start_time) }} - {{ formatClock(row.end_time) }}</span>
                </TableCell>
                <TableCell>
                  <p class="line-clamp-2 max-w-xs text-sm text-slate-600">{{ row.work_description || '-' }}</p>
                </TableCell>
                <TableCell>
                  <Badge :variant="getDailyReportStatusVariant(row.report_status)">
                    {{ row.report_status ? statusLabel(row.report_status) : '-' }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('companyAdmin.reports.dailyReports.viewDetail')"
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
