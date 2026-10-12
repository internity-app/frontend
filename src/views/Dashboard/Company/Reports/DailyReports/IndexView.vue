<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useDebounce } from '@vueuse/core';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import CompanyReportFilters from '../_components/CompanyReportFilters.vue';
import DailyReportDetailDialog from '@/views/Dashboard/School/Reports/DailyReports/_components/DailyReportDetailDialog.vue';
import {
  getDailyReportStatusVariant,
  getDailyReportPlacementLabel,
  formatReportDate,
  formatReportTime,
} from '@/views/Dashboard/School/Reports/DailyReports/_components/dailyReportHelpers';
import { useCompanyDailyReportsQuery } from '@/hooks/Company/Reports/DailyReports/dailyReport.queries';
import { BookOpen, Eye } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import { DAILY_REPORT_STATUS_LABELS } from '@/types/School/Reports/DailyReports/dailyReport';
import type { DailyReport, DailyReportStatus, CompanyDailyReportFilters } from '@/types/Company/Reports/DailyReports/dailyReport';

const pageIndex = ref(1);
const perPage = ref(10);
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

// Rentang tanggal tidak valid tidak dikirim ke backend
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

const resetPage = () => {
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const openDetail = (report: DailyReport) => {
  selectedReport.value = report;
  showDetailDialog.value = true;
};

const columns: ColumnDef<DailyReport>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'report_date',
    header: 'Tanggal',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700 whitespace-nowrap' }, formatReportDate(row.original.report_date)),
  },
  {
    id: 'student',
    header: 'Siswa',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.nis || '-'),
    ]),
  },
  {
    id: 'placement',
    header: 'Penempatan',
    cell: ({ row }) => h('span', { class: 'text-sm font-semibold text-navy-internity' }, getDailyReportPlacementLabel(row.original)),
  },
  {
    id: 'time',
    header: 'Jam',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700 whitespace-nowrap' }, `${formatReportTime(row.original.start_time)} - ${formatReportTime(row.original.end_time)}`),
  },
  {
    id: 'work_description',
    header: 'Uraian',
    cell: ({ row }) => h('p', { class: 'text-sm text-slate-600 line-clamp-2 max-w-xs' }, row.original.work_description || '-'),
  },
  {
    id: 'report_status',
    header: 'Status',
    cell: ({ row }) => h(
      Badge,
      { variant: getDailyReportStatusVariant(row.original.report_status) },
      () => (row.original.report_status ? DAILY_REPORT_STATUS_LABELS[row.original.report_status] : '-')
    ),
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => h(
      Button,
      { variant: 'outline', size: 'icon', title: 'Lihat Detail', onClick: () => openDetail(row.original) },
      () => h(Eye, { class: 'w-4 h-4 text-teal-600' })
    ),
  },
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Rekap Jurnal Harian Siswa"
      subtitle="Pantau jurnal harian siswa PKL di perusahaan Anda beserta status verifikasinya."
      :icon="BookOpen"
    />

    <CompanyReportFilters
      v-model:search="search"
      v-model:academic-year-id="academicYearId"
      v-model:period-id="periodId"
      v-model:report-status="reportStatus"
      v-model:start-date="startDate"
      v-model:end-date="endDate"
      search-placeholder="Cari nama siswa, NIS, atau uraian..."
      show-status
      @change="resetPage"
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
      @update:page-index="(p: number) => (pageIndex = p)"
      @update:per-page="handlePerPageChange"
    />

    <DailyReportDetailDialog v-model:open="showDetailDialog" :report="selectedReport" />
  </div>
</template>
