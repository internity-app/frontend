<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import CompanyReportFilters from '../_components/CompanyReportFilters.vue';
import DailyReportDetailDialog from '@/views/Dashboard/School/Reports/DailyReports/_components/DailyReportDetailDialog.vue';
import {
  getDailyReportStatusVariant,
  getDailyReportPlacementLabel,
} from '@/views/Dashboard/School/Reports/DailyReports/_components/dailyReportHelpers';
import { formatClock, formatDateLong } from '@/lib/date';
import { useCompanyDailyReportsQuery } from '@/hooks/Company/Reports/DailyReports/dailyReport.queries';
import { BookOpen, Eye } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import type { DailyReport, DailyReportStatus, CompanyDailyReportFilters } from '@/types/Company/Reports/DailyReports/dailyReport';

const { t, te } = useI18n();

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

const queryFilters = computed<CompanyDailyReportFilters>(() => {
  const f: CompanyDailyReportFilters = { page: pageIndex.value, per_page: perPage.value };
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

const { data, isLoading } = useCompanyDailyReportsQuery(queryFilters);

const openDetail = (report: DailyReport) => {
  selectedReport.value = report;
  showDetailDialog.value = true;
};

const statusLabel = (value: string) =>
  te(`companyAdmin.reports.dailyReports.status.${value}`) ? t(`companyAdmin.reports.dailyReports.status.${value}`) : value;

const columns = computed<ColumnDef<DailyReport>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyAdmin.reports.columns.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'report_date',
    header: t('companyAdmin.reports.columns.date'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700 whitespace-nowrap' }, formatDateLong(row.original.report_date)),
  },
  {
    id: 'student',
    header: t('companyAdmin.reports.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.nis || '-'),
    ]),
  },
  {
    id: 'placement',
    header: t('companyAdmin.reports.columns.placement'),
    cell: ({ row }) => h('span', { class: 'text-sm font-semibold text-navy-internity' }, getDailyReportPlacementLabel(row.original)),
  },
  {
    id: 'time',
    header: t('companyAdmin.reports.columns.time'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700 whitespace-nowrap' }, `${formatClock(row.original.start_time)} - ${formatClock(row.original.end_time)}`),
  },
  {
    id: 'work_description',
    header: t('companyAdmin.reports.columns.description'),
    cell: ({ row }) => h('p', { class: 'text-sm text-slate-600 line-clamp-2 max-w-xs' }, row.original.work_description || '-'),
  },
  {
    id: 'report_status',
    header: t('companyAdmin.reports.columns.status'),
    cell: ({ row }) => h(
      Badge,
      { variant: getDailyReportStatusVariant(row.original.report_status) },
      () => (row.original.report_status ? statusLabel(row.original.report_status) : '-')
    ),
  },
  {
    id: 'actions',
    header: t('companyAdmin.reports.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyAdmin.reports.dailyReports.viewDetail'),
        onClick: () => openDetail(row.original)
      }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' }))
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyAdmin.reports.dailyReports.title')"
      :subtitle="t('companyAdmin.reports.dailyReports.subtitle')"
      :icon="BookOpen"
    />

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
    >
      <template #toolbar>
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
      </template>
    </BaseTable>

    <DailyReportDetailDialog v-model:open="showDetailDialog" :report="selectedReport" />
  </div>
</template>
