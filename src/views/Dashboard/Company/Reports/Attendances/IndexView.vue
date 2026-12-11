<script setup lang="ts">
import { ref, computed } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import CompanyReportFilters from '../_components/CompanyReportFilters.vue';
import ExportDialog from '@/views/Dashboard/School/Reports/Attendances/_components/ExportDialog.vue';
import { useCompanyAttendanceReportsQuery } from '@/hooks/Company/Reports/Attendances/attendanceReport.queries';
import { CalendarCheck, Download } from '@lucide/vue';
import type {
  AttendanceReport,
  AttendanceReportSummary,
  CompanyAttendanceReportFilters,
} from '@/types/Company/Reports/Attendances/attendanceReport';
import type { AttendanceReportExportParams } from '@/types/School/Reports/Attendances/attendanceReport';

const { t } = useI18n();
const authStore = useAuthStore();
const canExport = computed(() => authStore.hasPermission('rekap-attendances:export'));
const showExportDialog = ref(false);

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();

const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const academicYearId = ref<number | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const startDate = ref('');
const endDate = ref('');

const isDateRangeValid = computed(() => !startDate.value || !endDate.value || endDate.value >= startDate.value);

const baseFilters = computed<AttendanceReportExportParams>(() => {
  const f: AttendanceReportExportParams = {};
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (academicYearId.value) f.academic_year_id = academicYearId.value;
  if (periodId.value) f.internship_period_id = periodId.value;
  if (isDateRangeValid.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

const queryFilters = computed<CompanyAttendanceReportFilters>(() => ({
  ...baseFilters.value,
  page: pageIndex.value,
  per_page: perPage.value,
}));

const { data, isLoading } = useCompanyAttendanceReportsQuery(queryFilters);
const items = computed<AttendanceReport[]>(() => data.value?.data?.data ?? []);

const getPlacementLabel = (row: AttendanceReport) => {
  switch (row.placement_type) {
    case 'School': return t('companyAdmin.reports.attendances.placement.School');
    case 'Industry':
    default: return row.company_name || '-';
  }
};

const SUMMARY_BADGES = computed<Array<{ key: keyof AttendanceReportSummary; label: string; variant: BadgeVariants['variant'] }>>(() => [
  { key: 'present', label: t('companyAdmin.reports.attendances.summary.present'), variant: 'success' },
  { key: 'late', label: t('companyAdmin.reports.attendances.summary.late'), variant: 'warning' },
  { key: 'compensation', label: t('companyAdmin.reports.attendances.summary.compensation'), variant: 'navyOutline' },
  { key: 'sick', label: t('companyAdmin.reports.attendances.summary.sick'), variant: 'teal' },
  { key: 'permission', label: t('companyAdmin.reports.attendances.summary.permission'), variant: 'tealOutline' },
  { key: 'alfa', label: t('companyAdmin.reports.attendances.summary.alfa'), variant: 'destructive' },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyAdmin.reports.attendances.title')"
      :subtitle="t('companyAdmin.reports.attendances.subtitle')"
      :icon="CalendarCheck"
    >
      <template #action>
        <Button v-if="canExport" variant="gradientTeal" @click="showExportDialog = true">
          <Download class="w-4 h-4" />
          {{ t('schoolReports.shared.export') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <CompanyReportFilters
          v-model:search="search"
          v-model:academic-year-id="academicYearId"
          v-model:period-id="periodId"
          v-model:start-date="startDate"
          v-model:end-date="endDate"
          :search-placeholder="t('companyAdmin.reports.attendances.searchPlaceholder')"
          @change="resetPage"
        />
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('companyAdmin.reports.columns.no') }}</TableHead>
              <TableHead>{{ t('companyAdmin.reports.columns.student') }}</TableHead>
              <TableHead>{{ t('companyAdmin.reports.columns.class') }}</TableHead>
              <TableHead>{{ t('companyAdmin.reports.columns.placement') }}</TableHead>
              <TableHead>{{ t('companyAdmin.reports.columns.summary') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.student_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.nis || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm font-semibold text-navy-internity">{{ row.class_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.major_name || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700">{{ getPlacementLabel(row) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-wrap gap-1">
                    <Badge v-for="b in SUMMARY_BADGES" :key="b.key" :variant="b.variant">
                      {{ b.label }}: {{ row.attendance_summary[b.key] }}
                    </Badge>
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

    <ExportDialog v-if="canExport" v-model:open="showExportDialog" :filters="baseFilters" />
  </div>
</template>
