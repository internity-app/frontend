<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDailyReportsQuery, useDailyReportFilterOptionsQuery } from '@/hooks/School/Reports/DailyReports/dailyReport.queries';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAuthStore } from '@/stores/auth';
import { BookOpen, Download, Eye } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import { DAILY_REPORT_STATUS_OPTIONS, DAILY_REPORT_STATUS_LABELS } from '@/types/School/Reports/DailyReports/dailyReport';
import type { DailyReport, DailyReportFilters, DailyReportStatus } from '@/types/School/Reports/DailyReports/dailyReport';
import DailyReportDetailDialog from './_components/DailyReportDetailDialog.vue';
import ExportDailyReportDialog from './_components/ExportDailyReportDialog.vue';
import {
  getDailyReportStatusVariant,
  getDailyReportPlacementLabel,
  formatReportDate,
  formatReportTime,
} from './_components/dailyReportHelpers';

const authStore = useAuthStore();
const canExport = computed(() => authStore.hasPermission('rekap-daily-reports:export'));

const pageIndex = ref(1);
const showExportDialog = ref(false);
const showDetailDialog = ref(false);
const selectedReport = ref<DailyReport | null>(null);

const filters = ref<DailyReportFilters>({
  page: 1,
  per_page: 10,
  search: '',
  academic_year_id: undefined,
  internship_period_id: undefined,
  major_id: undefined,
  class_id: undefined,
  company_id: undefined,
  school_supervisor_id: undefined,
  report_status: undefined,
  start_date: undefined,
  end_date: undefined,
});

// Validasi rentang tanggal (end_date >= start_date, sesuai rule backend)
interface DateRangeValues {
  start_date?: string;
  end_date?: string;
}

const dateRangeSchema = toTypedSchema(
  z
    .object({
      start_date: z.string().optional(),
      end_date: z.string().optional(),
    })
    .refine((v) => !v.start_date || !v.end_date || v.end_date >= v.start_date, {
      message: 'Tanggal akhir tidak boleh sebelum tanggal mulai',
      path: ['end_date'],
    })
);

const dateForm = useForm<DateRangeValues>({
  validationSchema: dateRangeSchema,
  initialValues: { start_date: '', end_date: '' },
});
const [startDate] = dateForm.defineField('start_date');
const [endDate] = dateForm.defineField('end_date');

watch([startDate, endDate], () => {
  const valid = !dateForm.errors.value.end_date;
  filters.value.start_date = startDate.value || undefined;
  filters.value.end_date = valid ? endDate.value || undefined : undefined;
  filters.value.page = 1;
  pageIndex.value = 1;
});

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

const queryFilters = computed(() => {
  const f = filters.value;
  const q: DailyReportFilters = { page: f.page || 1, per_page: f.per_page || 10 };
  if (debouncedSearch.value.trim()) q.search = debouncedSearch.value.trim();
  if (f.academic_year_id) q.academic_year_id = f.academic_year_id;
  if (f.internship_period_id) q.internship_period_id = f.internship_period_id;
  if (f.major_id) q.major_id = f.major_id;
  if (f.class_id) q.class_id = f.class_id;
  if (f.company_id) q.company_id = f.company_id;
  if (f.school_supervisor_id) q.school_supervisor_id = f.school_supervisor_id;
  if (f.report_status) q.report_status = f.report_status;
  if (f.start_date) q.start_date = f.start_date;
  if (f.end_date) q.end_date = f.end_date;
  return q;
});

const optionParams = ref<{ academic_year_id?: number; major_id?: number }>({});
const { data, isLoading } = useDailyReportsQuery(queryFilters);
const { data: filterOptions } = useDailyReportFilterOptionsQuery(optionParams);
// Daftar guru pembimbing hanya tersedia dari filter-options penempatan
const { data: placementOptions } = usePlacementFilterOptionsQuery();

const visibleClasses = computed(() => {
  const all = filterOptions.value?.data?.classes || [];
  return filters.value.major_id ? all.filter((c) => c.major_id === filters.value.major_id) : all;
});

const hasActiveFilters = computed(() => {
  const f = filters.value;
  return (
    !!f.search?.trim() ||
    f.academic_year_id !== undefined ||
    f.internship_period_id !== undefined ||
    f.major_id !== undefined ||
    f.class_id !== undefined ||
    f.company_id !== undefined ||
    f.school_supervisor_id !== undefined ||
    f.report_status !== undefined ||
    !!startDate.value ||
    !!endDate.value
  );
});

const handleResetFilters = () => {
  filters.value = {
    page: 1,
    per_page: filters.value.per_page || 10,
    search: '',
    academic_year_id: undefined,
    internship_period_id: undefined,
    major_id: undefined,
    class_id: undefined,
    company_id: undefined,
    school_supervisor_id: undefined,
    report_status: undefined,
    start_date: undefined,
    end_date: undefined,
  };
  dateForm.resetForm({ values: { start_date: '', end_date: '' } });
  pageIndex.value = 1;
};

const resetPage = () => {
  filters.value.page = 1;
  pageIndex.value = 1;
};

watch(debouncedSearch, () => resetPage());

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};

const handlePerPageChange = (newPerPage: number) => {
  filters.value.per_page = newPerPage;
  filters.value.page = 1;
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
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'report_date',
    header: 'Tanggal',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700 whitespace-nowrap' }, formatReportDate(row.original.report_date)),
  },
  {
    id: 'student',
    header: 'Siswa',
    cell: ({ row }) =>
      h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
        h('span', { class: 'text-xs text-slate-500' }, row.original.nis || '-'),
      ]),
  },
  {
    id: 'class',
    header: 'Kelas',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.class_name || '-'),
  },
  {
    id: 'placement',
    header: 'Penempatan',
    cell: ({ row }) => h('span', { class: 'text-sm font-semibold text-navy-internity' }, getDailyReportPlacementLabel(row.original)),
  },
  {
    id: 'time',
    header: 'Jam',
    cell: ({ row }) =>
      h(
        'span',
        { class: 'text-sm text-slate-700 whitespace-nowrap' },
        `${formatReportTime(row.original.start_time)} - ${formatReportTime(row.original.end_time)}`
      ),
  },
  {
    id: 'work_description',
    header: 'Uraian',
    cell: ({ row }) => h('p', { class: 'text-sm text-slate-600 line-clamp-2 max-w-xs' }, row.original.work_description || '-'),
  },
  {
    id: 'report_status',
    header: 'Status',
    cell: ({ row }) =>
      h(
        Badge,
        { variant: getDailyReportStatusVariant(row.original.report_status) },
        () => (row.original.report_status ? DAILY_REPORT_STATUS_LABELS[row.original.report_status] : '-')
      ),
  },
  {
    id: 'verified',
    header: 'Terverifikasi',
    cell: ({ row }) =>
      h(
        Badge,
        { variant: row.original.verified_by ? 'success' : 'secondary' },
        () => (row.original.verified_by ? 'Terverifikasi' : 'Belum')
      ),
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) =>
      h(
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
      title="Rekap Jurnal Harian"
      subtitle="Pantau jurnal harian PKL seluruh siswa beserta status verifikasinya."
      :icon="BookOpen"
    >
      <template #action>
        <Button v-if="canExport" variant="navy" @click="showExportDialog = true">
          <Download class="w-4 h-4 " /> Ekspor
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AcademicPeriodFilter
        :academic-years="filterOptions?.data?.academic_years || []"
        :periods="filterOptions?.data?.internship_periods || []"
        v-model:academic-year-id="filters.academic_year_id"
        v-model:period-id="filters.internship_period_id"
        @update:academic-year-id="resetPage"
        @update:period-id="resetPage"
      />

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <div class="w-full">
          <Input v-model="filters.search" placeholder="Cari nama siswa, NIS, atau uraian..." class="w-full" />
        </div>

        <div class="w-full">
          <Select
            :model-value="filters.major_id ? String(filters.major_id) : 'all'"
            @update:model-value="(v) => { filters.major_id = v === 'all' ? undefined : Number(v); filters.class_id = undefined; resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue placeholder="Jurusan" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Jurusan</SelectItem>
              <SelectItem v-for="m in filterOptions?.data?.majors || []" :key="m.id" :value="String(m.id)">
                {{ m.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full">
          <Select
            :model-value="filters.class_id ? String(filters.class_id) : 'all'"
            @update:model-value="(v) => { filters.class_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue placeholder="Kelas" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Kelas</SelectItem>
              <SelectItem v-for="c in visibleClasses" :key="c.id" :value="String(c.id)">
                {{ c.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full">
          <Select
            :model-value="filters.company_id ? String(filters.company_id) : 'all'"
            @update:model-value="(v) => { filters.company_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue placeholder="Perusahaan" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Perusahaan</SelectItem>
              <SelectItem v-for="cmp in filterOptions?.data?.companies || []" :key="cmp.id" :value="String(cmp.id)">
                {{ cmp.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full">
          <Select
            :model-value="filters.school_supervisor_id ? String(filters.school_supervisor_id) : 'all'"
            @update:model-value="(v) => { filters.school_supervisor_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue placeholder="Guru Pembimbing" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Guru Pembimbing</SelectItem>
              <SelectItem v-for="sv in placementOptions?.data?.supervisors || []" :key="sv.id" :value="String(sv.id)">
                {{ sv.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full">
          <Select
            :model-value="filters.report_status ?? 'all'"
            @update:model-value="(v) => { filters.report_status = v === 'all' ? undefined : (String(v) as DailyReportStatus); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue placeholder="Status Jurnal" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem v-for="st in DAILY_REPORT_STATUS_OPTIONS" :key="st" :value="st">
                {{ DAILY_REPORT_STATUS_LABELS[st] }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <div class="w-full">
          <Input v-model="startDate" type="date" class="w-full" aria-label="Tanggal mulai" />
          <p class="text-xs text-slate-500">Tanggal mulai</p>
        </div>
        <div class="w-full">
          <Input v-model="endDate" type="date" class="w-full" aria-label="Tanggal akhir" :min="startDate || undefined" />
          <p class="text-xs text-slate-500">Tanggal akhir</p>
          <p v-if="dateForm.errors.value.end_date" class="text-xs text-red-600">{{ dateForm.errors.value.end_date }}</p>
        </div>
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="data?.data?.data || []"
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

    <DailyReportDetailDialog v-model:open="showDetailDialog" :report="selectedReport" />
    <ExportDailyReportDialog v-model:open="showExportDialog" :filters="queryFilters" />
  </div>
</template>
