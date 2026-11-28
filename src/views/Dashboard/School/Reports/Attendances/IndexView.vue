<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { toast } from '@/lib/toast';
import { useI18n } from 'vue-i18n';
import * as z from 'zod';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PlacementOptionSelect from '@/components/ui/async-select/PlacementOptionSelect.vue';
import StudentOptionSelect from '@/components/ui/async-select/StudentOptionSelect.vue';
import { useAttendanceReportsQuery, useAttendanceReportFilterOptionsQuery } from '@/hooks/School/Reports/Attendances/attendanceReport.queries';
import ExportDialog from './_components/ExportDialog.vue';
import { CalendarCheck, Download } from '@lucide/vue';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/lib/stores/auth';
import type {
  AttendanceReport,
  AttendanceReportFilters,
  AttendanceReportExportParams,
  AttendanceReportFilterOptionsParams,
  AttendanceReportSummary,
} from '@/types/School/Reports/Attendances/attendanceReport';

const { t } = useI18n();
const authStore = useAuthStore();

const canExport = computed(() => authStore.hasPermission('rekap-attendances:export')
  || authStore.hasPermission('attendances:read')
  || authStore.hasPermission('rekap-attendances:read'));
const canReadFilterOptions = computed(() => authStore.hasPermission('attendances:read'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const showExportDialog = ref(false);

const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const academicYearId = ref<number | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const majorId = ref<number | undefined>(undefined);
const classId = ref<number | undefined>(undefined);
const companyId = ref<number | undefined>(undefined);
const supervisorId = ref<number | undefined>(undefined);
const studentId = ref<number | undefined>(undefined);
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

watch(dateRangeError, (message) => {
  if (message) toast.error(message);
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
  if (studentId.value) f.student_id = studentId.value;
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
  if (majorId.value) p.major_id = majorId.value;
  return p;
});

const { data, isLoading } = useAttendanceReportsQuery(queryFilters);
const items = computed<AttendanceReport[]>(() => data.value?.data?.data ?? []);
const { data: reportOptions } = canReadFilterOptions.value ? useAttendanceReportFilterOptionsQuery(optionParams) : { data: ref(undefined) };

const academicYears = computed(() => reportOptions.value?.data?.academic_years ?? []);
const periods = computed(() => reportOptions.value?.data?.internship_periods ?? []);
const majors = computed(() => reportOptions.value?.data?.majors ?? []);
const classes = computed(() => reportOptions.value?.data?.classes ?? []);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' ||
  majorId.value !== undefined ||
  classId.value !== undefined ||
  companyId.value !== undefined ||
  supervisorId.value !== undefined ||
  studentId.value !== undefined ||
  startDate.value !== '' ||
  endDate.value !== ''
);

const handleResetFilters = () => {
  search.value = '';
  academicYearId.value = undefined;
  periodId.value = undefined;
  majorId.value = undefined;
  classId.value = undefined;
  companyId.value = undefined;
  supervisorId.value = undefined;
  studentId.value = undefined;
  startDate.value = '';
  endDate.value = '';
  resetPage();
};

const handleMajorChange = (value: unknown) => {
  majorId.value = value === 'all' ? undefined : Number(value);
  classId.value = undefined;
  resetPage();
};

const getPlacementLabel = (row: AttendanceReport) => {
  switch (row.placement_type) {
    case 'School': return t('schoolReports.reports.attendances.placement.school');
    case 'Industry':
    default: return row.company_name || '-';
  }
};

const SUMMARY_BADGES: Array<{ key: keyof AttendanceReportSummary; variant: BadgeVariants['variant'] }> = [
  { key: 'present', variant: 'success' },
  { key: 'late', variant: 'warning' },
  { key: 'compensation', variant: 'navyOutline' },
  { key: 'sick', variant: 'teal' },
  { key: 'permission', variant: 'teal' },
  { key: 'alfa', variant: 'destructive' },
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolReports.reports.attendances.title')"
      :subtitle="t('schoolReports.reports.attendances.subtitle')"
      :icon="CalendarCheck"
    >
      <template #action>
        <Button v-if="canExport" variant="gradientTeal" @click="showExportDialog = true">
          <Download class="w-4 h-4 " /> {{ t('schoolReports.shared.export') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            :academic-years="academicYears"
            :periods="periods"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="periodId"
            @update:period-id="resetPage"
          />

          <Input v-model="search" :placeholder="t('schoolReports.shared.searchStudentNis')" @update:model-value="resetPage" />

          <StudentOptionSelect v-model="studentId" :placeholder="t('schoolReports.shared.student')" @update:model-value="resetPage" />

          <Select v-if="majors.length" :model-value="majorId ? String(majorId) : 'all'" @update:model-value="handleMajorChange">
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolReports.shared.major')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allMajors') }}</SelectItem>
              <SelectItem v-for="mj in majors" :key="mj.id" :value="String(mj.id)">{{ mj.name }}</SelectItem>
            </SelectContent>
          </Select>

          <Select
            v-if="classes.length"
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

          <PlacementOptionSelect
            v-model="supervisorId"
            kind="supervisor"
            :placeholder="t('schoolReports.shared.supervisor')"
            @update:model-value="resetPage"
          />

          <PlacementOptionSelect
            v-model="companyId"
            kind="company"
            :placeholder="t('schoolReports.shared.company')"
            @update:model-value="resetPage"
          />

          <div>
            <label class="text-xs font-medium text-slate-600" for="attendance-start-date">{{ t('schoolReports.reports.attendances.startDate') }}</label>
            <DateInput id="attendance-start-date" v-model="startDate" @update:model-value="resetPage" />
          </div>

          <div>
            <label class="text-xs font-medium text-slate-600" for="attendance-end-date">{{ t('schoolReports.reports.attendances.endDate') }}</label>
            <DateInput id="attendance-end-date" v-model="endDate" :min="startDate || undefined" @update:model-value="resetPage" />
          </div>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolReports.shared.no') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.student') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.classMajor') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.placement') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.supervisor') }}</TableHead>
              <TableHead>{{ t('schoolReports.reports.attendances.summary') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.student_id ?? idx">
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
                  <span class="text-sm text-slate-700">{{ row.school_supervisor_name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-wrap gap-1">
                    <Badge v-for="b in SUMMARY_BADGES" :key="b.key" :variant="b.variant">
                      {{ t(`schoolReports.reports.attendances.summaryLabels.${b.key}`) }}: {{ row.attendance_summary[b.key] }}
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

    <ExportDialog v-model:open="showExportDialog" :filters="baseFilters" />
  </div>
</template>
