<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDailyReportsQuery, useDailyReportFilterOptionsQuery } from '@/hooks/School/Reports/DailyReports/dailyReport.queries';
import { useExportDailyReportsZipMutation } from '@/hooks/School/Reports/DailyReports/dailyReport.mutations';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAuthStore } from '@/stores/auth';
import { BookOpen, Download, Eye, FolderArchive, Loader2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import { DAILY_REPORT_STATUS_OPTIONS } from '@/types/School/Reports/DailyReports/dailyReport';
import type { DailyReport, DailyReportFilters, DailyReportStatus } from '@/types/School/Reports/DailyReports/dailyReport';
import DailyReportDetailDialog from './_components/DailyReportDetailDialog.vue';
import ExportDailyReportDialog from './_components/ExportDailyReportDialog.vue';
import {
  getDailyReportStatusVariant,
  getDailyReportPlacementLabel,
} from './_components/dailyReportHelpers';
import { formatClock, formatDateLong } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';

const { t, te } = useI18n();
const authStore = useAuthStore();
/**
 * Sama dengan ExportDailyReportRequest di backend: izin ekspor atau salah satu izin baca.
 */
const canExport = computed(() => authStore.hasPermission('rekap-daily-reports:export')
  || authStore.hasPermission('daily-reports:read')
  || authStore.hasPermission('rekap-daily-reports:read'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const showExportDialog = ref(false);
const showDetailDialog = ref(false);
const selectedReport = ref<DailyReport | null>(null);

const filters = ref<DailyReportFilters>({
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

interface DateRangeValues {
  start_date?: string;
  end_date?: string;
}

const dateRangeSchema = computed(() => toTypedSchema(
  z
    .object({
      start_date: z.string().optional(),
      end_date: z.string().optional(),
    })
    .refine((v) => !v.start_date || !v.end_date || v.end_date >= v.start_date, {
      message: t('schoolReports.dailyReports.dateRangeError'),
      path: ['end_date'],
    })
));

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

const optionParams = ref<{ academic_year_id?: number; major_id?: number }>({});
const { data, isLoading } = useDailyReportsQuery(queryFilters);
const canReadFilterOptions = computed(() => authStore.hasPermission('rekap-daily-reports:read'));
const { data: filterOptions } = canReadFilterOptions.value ? useDailyReportFilterOptionsQuery(optionParams) : { data: ref(undefined) };
const canReadPlacements = computed(() => authStore.hasPermission('placements:read'));
const { data: placementOptions } = canReadPlacements.value ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };

const visibleClasses = computed(() => {
  const all = filterOptions.value?.data?.classes || [];
  return filters.value.major_id ? all.filter((c) => c.major_id === filters.value.major_id) : all;
});

const hasActiveFilters = computed(() => {
  const f = filters.value;
  return (
    !!f.search?.trim() ||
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

const columns = computed<ColumnDef<DailyReport>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolReports.shared.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'report_date',
    header: t('schoolReports.dailyReports.columns.date'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700 whitespace-nowrap' }, formatDateLong(row.original.report_date)),
  },
  {
    id: 'student',
    header: t('schoolReports.shared.student'),
    cell: ({ row }) =>
      h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
        h('span', { class: 'text-xs text-slate-500' }, row.original.nis || '-'),
      ]),
  },
  {
    id: 'class',
    header: t('schoolReports.shared.class'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.class_name || '-'),
  },
  {
    id: 'placement',
    header: t('schoolReports.shared.placement'),
    cell: ({ row }) => h('span', { class: 'text-sm font-semibold text-navy-internity' }, getDailyReportPlacementLabel(row.original)),
  },
  {
    id: 'time',
    header: t('schoolReports.dailyReports.columns.time'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'text-sm text-slate-700 whitespace-nowrap' },
        `${formatClock(row.original.start_time)} - ${formatClock(row.original.end_time)}`
      ),
  },
  {
    id: 'work_description',
    header: t('schoolReports.dailyReports.columns.description'),
    cell: ({ row }) => h('p', { class: 'text-sm text-slate-600 line-clamp-2 max-w-xs' }, row.original.work_description || '-'),
  },
  {
    id: 'report_status',
    header: t('schoolReports.shared.status'),
    cell: ({ row }) =>
      h(
        Badge,
        { variant: getDailyReportStatusVariant(row.original.report_status) },
        () => (row.original.report_status ? statusLabel(row.original.report_status) : '-')
      ),
  },
  {
    id: 'verified',
    header: t('schoolReports.dailyReports.columns.verified'),
    cell: ({ row }) =>
      h(
        Badge,
        { variant: row.original.verified_by ? 'success' : 'secondary' },
        () => (row.original.verified_by ? t('schoolReports.dailyReports.verified') : t('schoolReports.dailyReports.notYet'))
      ),
  },
  {
    id: 'actions',
    header: t('schoolReports.shared.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('schoolReports.dailyReports.viewDetail'),
        onClick: () => openDetail(row.original)
      }, () => h(Eye, { class: 'w-4 h-4' }))
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolReports.dailyReports.title')"
      :subtitle="t('schoolReports.dailyReports.subtitle')"
      :icon="BookOpen"
    >
      <template #action>
        <Button v-if="canExport" variant="outline" :disabled="isDownloadingZip" @click="handleDownloadZip">
          <Loader2 v-if="isDownloadingZip" class="w-4 h-4 animate-spin" />
          <FolderArchive v-else class="w-4 h-4" />
          {{ t('schoolReports.dailyReports.downloadZip') }}
        </Button>
        <Button v-if="canExport" variant="teal" @click="showExportDialog = true">
          <Download class="w-4 h-4 " /> {{ t('schoolReports.shared.export') }}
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
          <Input v-model="filters.search" :placeholder="t('schoolReports.dailyReports.searchPlaceholder')" class="w-full" />
        </div>

        <div class="w-full">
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
        </div>

        <div class="w-full">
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
        </div>

        <div class="w-full">
          <Select
            :model-value="filters.company_id ? String(filters.company_id) : 'all'"
            @update:model-value="(v) => { filters.company_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.shared.company')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allCompanies') }}</SelectItem>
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
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.shared.supervisor')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allSupervisors') }}</SelectItem>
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
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.dailyReports.statusFilter')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.dailyReports.allStatus') }}</SelectItem>
              <SelectItem v-for="st in DAILY_REPORT_STATUS_OPTIONS" :key="st" :value="st">
                {{ statusLabel(st) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <div class="w-full">
          <DateInput v-model="startDate" class="w-full" :aria-label="t('schoolReports.dailyReports.startDate')" />
          <p class="text-xs text-slate-500">{{ t('schoolReports.dailyReports.startDate') }}</p>
        </div>
        <div class="w-full">
          <DateInput v-model="endDate" class="w-full" :aria-label="t('schoolReports.dailyReports.endDate')" :min="startDate || undefined" />
          <p class="text-xs text-slate-500">{{ t('schoolReports.dailyReports.endDate') }}</p>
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
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />

    <DailyReportDetailDialog v-model:open="showDetailDialog" :report="selectedReport" />
    <ExportDailyReportDialog v-model:open="showExportDialog" :filters="queryFilters" />
  </div>
</template>
