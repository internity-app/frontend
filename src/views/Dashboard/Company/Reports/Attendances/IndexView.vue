<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useDebounce } from '@vueuse/core';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import CompanyReportFilters from '../_components/CompanyReportFilters.vue';
import { useCompanyAttendanceReportsQuery } from '@/hooks/Company/Reports/Attendances/attendanceReport.queries';
import { CalendarCheck } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type {
  AttendanceReport,
  AttendanceReportSummary,
  CompanyAttendanceReportFilters,
} from '@/types/Company/Reports/Attendances/attendanceReport';

const pageIndex = ref(1);
const perPage = ref(10);

const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const academicYearId = ref<number | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const startDate = ref('');
const endDate = ref('');

const isDateRangeValid = computed(() => !startDate.value || !endDate.value || endDate.value >= startDate.value);

// Rentang tanggal tidak valid tidak dikirim ke backend
const queryFilters = computed<CompanyAttendanceReportFilters>(() => {
  const f: CompanyAttendanceReportFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (academicYearId.value) f.academic_year_id = academicYearId.value;
  if (periodId.value) f.internship_period_id = periodId.value;
  if (isDateRangeValid.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

const { data, isLoading } = useCompanyAttendanceReportsQuery(queryFilters);

const resetPage = () => {
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

// Mengikuti PlacementType di backend: Industry -> perusahaan, Entrepreneurship -> usaha sendiri, School -> sekolah
const getPlacementLabel = (row: AttendanceReport) => {
  switch (row.placement_type) {
    case 'Entrepreneurship': return 'Wirausaha';
    case 'School': return 'Sekolah';
    case 'Industry':
    default: return row.company_name || '-';
  }
};

const SUMMARY_BADGES: Array<{ key: keyof AttendanceReportSummary; label: string; variant: BadgeVariants['variant'] }> = [
  { key: 'present', label: 'Hadir', variant: 'success' },
  { key: 'late', label: 'Terlambat', variant: 'warning' },
  { key: 'compensation', label: 'Kompensasi', variant: 'secondary' },
  { key: 'sick', label: 'Sakit', variant: 'teal' },
  { key: 'permission', label: 'Izin', variant: 'teal' },
  { key: 'dispensation', label: 'Dispensasi', variant: 'outline' },
  { key: 'alfa', label: 'Alfa', variant: 'destructive' },
];

const columns: ColumnDef<AttendanceReport>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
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
    id: 'class',
    header: 'Kelas & Jurusan',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm font-semibold text-navy-internity' }, row.original.class_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.major_name || '-'),
    ]),
  },
  {
    id: 'placement',
    header: 'Penempatan',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, getPlacementLabel(row.original)),
  },
  {
    id: 'summary',
    header: 'Rekap Kehadiran',
    cell: ({ row }) => h(
      'div',
      { class: 'flex flex-wrap gap-1' },
      SUMMARY_BADGES.map((b) => h(Badge, { key: b.key, variant: b.variant }, () => `${b.label}: ${row.original.attendance_summary[b.key]}`))
    ),
  },
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Rekap Absensi Siswa"
      subtitle="Ringkasan kehadiran siswa PKL yang berada di perusahaan Anda."
      :icon="CalendarCheck"
    />

    <CompanyReportFilters
      v-model:search="search"
      v-model:academic-year-id="academicYearId"
      v-model:period-id="periodId"
      v-model:start-date="startDate"
      v-model:end-date="endDate"
      search-placeholder="Cari nama siswa, NIS, perusahaan, atau cabang..."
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
  </div>
</template>
