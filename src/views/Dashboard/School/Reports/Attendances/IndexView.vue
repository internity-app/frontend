<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import * as z from 'zod';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAttendanceReportsQuery, useAttendanceReportFilterOptionsQuery } from '@/hooks/School/Reports/Attendances/attendanceReport.queries';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import ExportDialog from './_components/ExportDialog.vue';
import { CalendarCheck, Download } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import type { ColumnDef } from '@tanstack/vue-table';
import type {
  AttendanceReport,
  AttendanceReportFilters,
  AttendanceReportExportParams,
  AttendanceReportFilterOptionsParams,
  AttendanceReportSummary,
} from '@/types/School/Reports/Attendances/attendanceReport';

const { t } = useI18n();
const authStore = useAuthStore();

const canExport = computed(() => authStore.hasPermission('rekap-attendances:export'));
/**
 * Endpoint filter-options butuh `attendances:read` (berbeda dari `rekap-attendances:read`).
 */
const canReadFilterOptions = computed(() => authStore.hasPermission('attendances:read'));

const pageIndex = ref(1);
const perPage = ref(10);
const showExportDialog = ref(false);

const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const academicYearId = ref<number | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const majorId = ref<number | undefined>(undefined);
const classId = ref<number | undefined>(undefined);
const companyId = ref<number | undefined>(undefined);
const supervisorId = ref<number | undefined>(undefined);
const startDate = ref('');
const endDate = ref('');

const dateRangeSchema = computed(() => z
  .object({ start: z.string(), end: z.string() })
  .refine((v) => !v.start || !v.end || v.end >= v.start, {
    message: t('schoolReports.reports.attendances.dateRangeError'),
    path: ['end'],
  }));

const dateRangeError = computed(() => {
  const result = dateRangeSchema.value.safeParse({ start: startDate.value, end: endDate.value });
  return result.success ? '' : result.error.issues[0]?.message ?? '';
});

const baseFilters = computed<AttendanceReportExportParams>(() => {
  const f: AttendanceReportExportParams = {};
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (academicYearId.value) f.academic_year_id = academicYearId.value;
  if (periodId.value) f.internship_period_id = periodId.value;
  if (majorId.value) f.major_id = majorId.value;
  if (classId.value) f.class_id = classId.value;
  if (companyId.value) f.company_id = companyId.value;
  if (supervisorId.value) f.school_supervisor_id = supervisorId.value;
  if (!dateRangeError.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

const queryFilters = computed<AttendanceReportFilters>(() => ({
  ...baseFilters.value,
  page: pageIndex.value,
  per_page: perPage.value,
}));

const optionParams = computed<AttendanceReportFilterOptionsParams>(() => {
  const p: AttendanceReportFilterOptionsParams = {};
  if (academicYearId.value) p.academic_year_id = academicYearId.value;
  if (majorId.value) p.major_id = majorId.value;
  return p;
});

const { data, isLoading } = useAttendanceReportsQuery(queryFilters);
const { data: reportOptions } = useAttendanceReportFilterOptionsQuery(optionParams, canReadFilterOptions);
const { data: placementOptions } = usePlacementFilterOptionsQuery();

const academicYears = computed(() => reportOptions.value?.data?.academic_years ?? placementOptions.value?.data?.academic_years ?? []);
const periods = computed(() => reportOptions.value?.data?.internship_periods ?? placementOptions.value?.data?.internship_periods ?? []);
const companies = computed(() => reportOptions.value?.data?.companies ?? placementOptions.value?.data?.companies ?? []);
const supervisors = computed(() => placementOptions.value?.data?.supervisors ?? []);
const majors = computed(() => reportOptions.value?.data?.majors ?? []);
const classes = computed(() => reportOptions.value?.data?.classes ?? []);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' ||
  academicYearId.value !== undefined ||
  periodId.value !== undefined ||
  majorId.value !== undefined ||
  classId.value !== undefined ||
  companyId.value !== undefined ||
  supervisorId.value !== undefined ||
  startDate.value !== '' ||
  endDate.value !== ''
);

const resetPage = () => {
  pageIndex.value = 1;
};

const handleResetFilters = () => {
  search.value = '';
  academicYearId.value = undefined;
  periodId.value = undefined;
  majorId.value = undefined;
  classId.value = undefined;
  companyId.value = undefined;
  supervisorId.value = undefined;
  startDate.value = '';
  endDate.value = '';
  pageIndex.value = 1;
};

const handleMajorChange = (value: unknown) => {
  majorId.value = value === 'all' ? undefined : Number(value);
  classId.value = undefined;
  resetPage();
};

const handlePerPageChange = (newPerPage: number) => {
  perPage.value = newPerPage;
  pageIndex.value = 1;
};

const getPlacementLabel = (row: AttendanceReport) => {
  switch (row.placement_type) {
    case 'Entrepreneurship': return t('schoolReports.reports.attendances.placement.entrepreneurship');
    case 'School': return t('schoolReports.reports.attendances.placement.school');
    case 'Industry':
    default: return row.company_name || '-';
  }
};

const SUMMARY_BADGES: Array<{ key: keyof AttendanceReportSummary; variant: BadgeVariants['variant'] }> = [
  { key: 'present', variant: 'success' },
  { key: 'late', variant: 'warning' },
  { key: 'compensation', variant: 'secondary' },
  { key: 'sick', variant: 'teal' },
  { key: 'permission', variant: 'teal' },
  { key: 'dispensation', variant: 'outline' },
  { key: 'alfa', variant: 'destructive' },
];

const columns = computed<ColumnDef<AttendanceReport>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolReports.shared.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'student',
    header: t('schoolReports.shared.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.nis || '-'),
    ]),
  },
  {
    id: 'class',
    header: t('schoolReports.shared.classMajor'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm font-semibold text-navy-internity' }, row.original.class_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.major_name || '-'),
    ]),
  },
  {
    id: 'placement',
    header: t('schoolReports.shared.placement'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, getPlacementLabel(row.original)),
  },
  {
    id: 'supervisor',
    header: t('schoolReports.shared.supervisor'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.school_supervisor_name || '-'),
  },
  {
    id: 'summary',
    header: t('schoolReports.reports.attendances.summary'),
    cell: ({ row }) => h(
      'div',
      { class: 'flex flex-wrap gap-1' },
      SUMMARY_BADGES.map((b) => h(Badge, { key: b.key, variant: b.variant }, () => `${t(`schoolReports.reports.attendances.summaryLabels.${b.key}`)}: ${row.original.attendance_summary[b.key]}`))
    ),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolReports.reports.attendances.title')"
      :subtitle="t('schoolReports.reports.attendances.subtitle')"
      :icon="CalendarCheck"
    >
      <template #action>
        <Button v-if="canExport" variant="outline" @click="showExportDialog = true">
          <Download class="w-4 h-4 " /> {{ t('schoolReports.shared.export') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AcademicPeriodFilter
        :academic-years="academicYears"
        :periods="periods"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="periodId"
        @update:period-id="resetPage"
      />

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <div class="w-full">
          <Input v-model="search" :placeholder="t('schoolReports.shared.searchStudentNis')" class="w-full" @update:model-value="resetPage" />
        </div>

        <div v-if="majors.length" class="w-full">
          <Select :model-value="majorId ? String(majorId) : 'all'" @update:model-value="handleMajorChange">
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolReports.shared.major')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allMajors') }}</SelectItem>
              <SelectItem v-for="mj in majors" :key="mj.id" :value="String(mj.id)">{{ mj.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div v-if="classes.length" class="w-full">
          <Select
            :model-value="classId ? String(classId) : 'all'"
            @update:model-value="(v) => { classId = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolReports.shared.class')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allClasses') }}</SelectItem>
              <SelectItem v-for="cl in classes" :key="cl.id" :value="String(cl.id)">{{ cl.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full">
          <Select
            :model-value="companyId ? String(companyId) : 'all'"
            @update:model-value="(v) => { companyId = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolReports.shared.company')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allCompanies') }}</SelectItem>
              <SelectItem v-for="cmp in companies" :key="cmp.id" :value="String(cmp.id)">{{ cmp.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full md:col-span-2">
          <Select
            :model-value="supervisorId ? String(supervisorId) : 'all'"
            @update:model-value="(v) => { supervisorId = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolReports.shared.supervisor')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allSupervisors') }}</SelectItem>
              <SelectItem v-for="sv in supervisors" :key="sv.id" :value="String(sv.id)">{{ sv.name || '-' }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <div class="w-full">
          <label class="text-xs font-medium text-slate-600" for="attendance-start-date">{{ t('schoolReports.reports.attendances.startDate') }}</label>
          <DateInput id="attendance-start-date" v-model="startDate" class="w-full" @update:model-value="resetPage" />
        </div>
        <div class="w-full">
          <label class="text-xs font-medium text-slate-600" for="attendance-end-date">{{ t('schoolReports.reports.attendances.endDate') }}</label>
          <DateInput id="attendance-end-date" v-model="endDate" :min="startDate || undefined" class="w-full" @update:model-value="resetPage" />
          <p v-if="dateRangeError" class="text-xs text-red-600">{{ dateRangeError }}</p>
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
      @update:page-index="(p: number) => (pageIndex = p)"
      @update:per-page="handlePerPageChange"
    />

    <ExportDialog v-model:open="showExportDialog" :filters="baseFilters" />
  </div>
</template>
