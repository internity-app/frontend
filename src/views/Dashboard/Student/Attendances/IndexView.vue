<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { bulkSelectColumn, useBulkSelection } from '@/composables/Common/useBulkSelection';
import PageHeader from '@/components/ui/PageHeader.vue';
import BulkActionBar from '@/components/ui/BulkActionBar.vue';
import BulkResultDialog from '@/components/ui/BulkResultDialog.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import PlacementFilter from '@/components/ui/PlacementFilter.vue';
import { useOwnActivePlacementsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Badge } from '@/components/ui/badge';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import type { PreviewImage } from '@/types/Common/imagePreview';
import { useAttendancesQuery, useAttendanceFilterOptionsQuery } from '@/hooks/Student/Attendances/attendance.queries';
import { useExportStudentAttendancePdfMutation } from '@/hooks/Student/Attendances/attendance.mutations';
import VerifyAttendanceDialog from './_components/VerifyAttendanceDialog.vue';
import ManualAttendanceDialog from './_components/ManualAttendanceDialog.vue';
import ExportAttendanceDialog from '@/views/Dashboard/School/Reports/Attendances/_components/ExportDialog.vue';
import { formatDateWithWeekday, formatTime } from '@/lib/date';
import { LOCATION_BADGE } from './_components/attendanceHelpers';
import { CalendarCheck, Camera, CircleAlert, CircleCheck, Download, Eye, FileDown, Loader2, Plus, CheckCircle, TriangleAlert } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import {
  ATTENDANCE_STATUS_VARIANTS,
  ATTENDANCE_VERIFICATION_VARIANTS,
} from '@/types/Student/Attendances/attendance';
import type { Attendance, AttendanceExportPdfParams, AttendanceFile, AttendanceFilterOptionsParams, AttendanceFilters, AttendanceLocation } from '@/types/Student/Attendances/attendance';
import type { AttendanceReportExportParams } from '@/types/School/Reports/Attendances/attendanceReport';
import type { BulkResult } from '@/types/api';

const { t, te } = useI18n();
const router = useRouter();

const labelOf = (section: string, value: string): string => {
  const key = `studentAttendance.attendances.${section}.${value}`;
  return te(key) ? t(key) : value;
};
const authStore = useAuthStore();

const isStudent = computed(() => authStore.hasRoleType('Student'));
const canCheckIn = computed(() => isStudent.value && authStore.hasPermission('attendances:create'));
const canValidate = computed(() => authStore.hasPermission('validate-attendances:approve'));
const isVoidedLeave = (attendance: Attendance) =>
  attendance.attendance_status === 'Leave' || attendance.voided_attendance_snapshot !== null;

/** Daftar siswa pada dialog absen manual: alokasi untuk akun perusahaan, penempatan untuk akun lain. */
const canManualInput = computed(() =>
  canValidate.value && authStore.hasPermission(authStore.isCompanyUser ? 'mentor-allocations:read' : 'placements:read')
);

const canExport = computed(() => authStore.hasPermission('attendances:read'));
const canExportPdf = computed(() => isStudent.value && authStore.hasPermission('attendances:export'));
const showExport = ref(false);

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const academicYearId = ref<number | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const placementId = ref<number | undefined>(undefined);
const startDate = ref('');
const endDate = ref('');

const isDateRangeValid = computed(() => !startDate.value || !endDate.value || endDate.value >= startDate.value);
const dateRangeError = computed(() => (isDateRangeValid.value ? '' : t('studentAttendance.attendances.index.dateRangeError')));

const queryFilters = computed<AttendanceFilters>(() => {
  const f: AttendanceFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (periodId.value) f.internship_period_id = periodId.value;
  if (placementId.value) f.internship_placement_id = placementId.value;
  if (isDateRangeValid.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

/** Endpoint ekspor tidak mengenal filter penempatan. */
const exportFilters = computed<AttendanceReportExportParams>(() => {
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

const pdfParams = computed<AttendanceExportPdfParams>(() => {
  const f: AttendanceExportPdfParams = {};
  if (placementId.value) f.internship_placement_id = placementId.value;
  if (isDateRangeValid.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

const { mutate: exportPdf, isPending: isExportingPdf } = useExportStudentAttendancePdfMutation();

const optionParams = computed<AttendanceFilterOptionsParams>(() => (academicYearId.value ? { academic_year_id: academicYearId.value } : {}));

const { data, isLoading } = useAttendancesQuery(queryFilters);
const { data: filterOptions } = useAttendanceFilterOptionsQuery(optionParams);
const academicYears = computed(() => filterOptions.value?.data?.academic_years ?? []);
const periods = computed(() => filterOptions.value?.data?.internship_periods ?? []);

const { options: placementOptions } = authStore.hasPermission('placements:read') ? useOwnActivePlacementsQuery() : { options: computed(() => []) };
const showPlacementFilter = computed(() => isStudent.value && placementOptions.value.length > 1);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' ||
  placementId.value !== undefined ||
  startDate.value !== '' ||
  endDate.value !== ''
);

watch(debouncedSearch, resetPage);

const handleResetFilters = () => {
  search.value = '';
  academicYearId.value = undefined;
  periodId.value = undefined;
  placementId.value = undefined;
  startDate.value = '';
  endDate.value = '';
  resetPage();
};

const showVerifyDialog = ref(false);
const showManualDialog = ref(false);
const selectedAttendance = ref<Attendance | null>(null);

const openDetail = (attendance: Attendance) => {
  router.push({ name: 'student.attendances.detail', params: { id: attendance.id } });
};

const attendances = computed<Attendance[]>(() => data.value?.data?.data ?? []);
const selection = useBulkSelection();
const { selectedIds } = selection;
const isBulkVerify = ref(false);
const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

watch(queryFilters, selection.clear);

const openVerify = (attendance: Attendance) => {
  selectedAttendance.value = attendance;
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

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const attendancePhotos = (attendance: Attendance): PreviewImage[] => {
  const photos: PreviewImage[] = [];
  if (attendance.check_in_file) photos.push({ url: attendance.check_in_file.file_path, title: t('studentAttendance.attendances.index.checkInPhoto') });
  if (attendance.check_out_file) photos.push({ url: attendance.check_out_file.file_path, title: t('studentAttendance.attendances.index.checkOutPhoto') });
  return photos;
};

/** Jam presensi; bila ada foto, jam menjadi tombol yang membuka dialog preview foto. */
const photoTime = (attendance: Attendance, kind: 'in' | 'out', label: string, colorClass: string) => {
  const file: AttendanceFile | null = kind === 'in' ? attendance.check_in_file : attendance.check_out_file;
  if (!file) return h('span', { class: `font-mono text-sm font-bold ${colorClass}` }, label);
  const title = t(kind === 'in' ? 'studentAttendance.attendances.index.checkInPhoto' : 'studentAttendance.attendances.index.checkOutPhoto');
  const photos = attendancePhotos(attendance);
  const index = kind === 'in' ? 0 : photos.length - 1;
  return h('button', {
    type: 'button',
    title,
    class: `cursor-pointer font-mono text-sm font-bold underline decoration-dotted underline-offset-4 ${colorClass}`,
    onClick: () => showPreview(photos, index),
  }, label);
};

const columns = computed<ColumnDef<Attendance>[]>(() => [
  ...(canValidate.value ? [bulkSelectColumn<Attendance>({
    selection,
    rows: () => attendances.value,
    title: t('studentAttendance.attendances.index.selectAllPending'),
    isSelectable: (attendance) => attendance.verification_status === 'Pending' && !isVoidedLeave(attendance)
  })] : []),
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('studentAttendance.attendances.index.columns.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  ...(isStudent.value ? [] : [{
    id: 'student',
    header: t('studentAttendance.attendances.index.columns.student'),
    cell: ({ row }: { row: { original: Attendance } }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.internship_placement?.student?.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.internship_placement?.student?.class?.name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.internship_placement?.company_branch?.name || row.original.internship_placement?.company?.name || ''),
    ]),
  } satisfies ColumnDef<Attendance>]),
  {
    id: 'date',
    header: t('studentAttendance.attendances.index.columns.dateLocation'),
    cell: ({ row }) => h('div', { class: 'flex flex-col gap-1' }, [
      h('span', { class: 'text-sm font-semibold text-navy-internity whitespace-nowrap' }, formatDateWithWeekday(row.original.attendance_date ?? row.original.created_at)),
      h('div', { class: 'flex flex-wrap items-center gap-1.5' }, [
        row.original.attendance_location && LOCATION_BADGE[row.original.attendance_location]
          ? h(Badge, { variant: LOCATION_BADGE[row.original.attendance_location].variant, class: 'gap-1.5 px-2.5 py-1' }, () => [
            h(LOCATION_BADGE[row.original.attendance_location as AttendanceLocation].icon, { class: 'w-3.5 h-3.5' }),
            labelOf('location', row.original.attendance_location as AttendanceLocation),
          ])
          : null,
        row.original.distance_meter !== null && row.original.distance_meter !== undefined
          ? h(Badge, { variant: row.original.is_inside_geofence ? 'success' : 'warning', class: 'gap-1.5 px-2.5 py-1' }, () => [
            h(row.original.is_inside_geofence ? CircleCheck : CircleAlert, { class: 'w-3.5 h-3.5' }),
            row.original.is_inside_geofence ? t('studentAttendance.attendances.insideRadius') : t('studentAttendance.attendances.outsideRadius'),
          ])
          : null,
      ]),
    ]),
  },
  {
    id: 'check_in',
    header: t('studentAttendance.attendances.index.columns.checkIn'),
    cell: ({ row }) => photoTime(row.original, 'in', formatTime(row.original.check_in_at) || '-', 'text-teal-internity'),
  },
  {
    id: 'check_out',
    header: t('studentAttendance.attendances.index.columns.checkOut'),
    cell: ({ row }) => photoTime(row.original, 'out', row.original.check_out_at ? formatTime(row.original.check_out_at) : t('studentAttendance.attendances.index.notYet'), 'text-amber-600'),
  },
  {
    id: 'status',
    header: t('studentAttendance.attendances.index.columns.attendance'),
    cell: ({ row }) => h('div', { class: 'flex flex-col items-start gap-1' }, [
      row.original.attendance_status
        ? h(Badge, { variant: ATTENDANCE_STATUS_VARIANTS[row.original.attendance_status] }, () => labelOf('status', row.original.attendance_status as string))
        : h('span', { class: 'text-sm text-slate-400' }, '-'),
      row.original.is_mock_location
        ? h('span', { class: 'flex items-center gap-1 text-xs font-semibold text-red-600' }, [h(TriangleAlert, { class: 'w-3 h-3' }), t('studentAttendance.attendances.fakeGps')])
        : null,
    ]),
  },
  {
    id: 'verification',
    header: t('studentAttendance.attendances.index.columns.verification'),
    cell: ({ row }) => h('div', { class: 'flex flex-col items-start gap-1' }, [
      row.original.verification_status
        ? h(Badge, { variant: ATTENDANCE_VERIFICATION_VARIANTS[row.original.verification_status] }, () => labelOf('verification', row.original.verification_status as string))
        : h('span', { class: 'text-sm text-slate-400' }, '-'),
      row.original.is_overtime ? h(Badge, { variant: 'teal' }, () => t('studentAttendance.attendances.overtime')) : null,
      row.original.session_type === 'Overtime' ? h(Badge, { variant: 'secondary' }, () => t('studentAttendance.attendances.sessionOvertime')) : null,
      row.original.is_overtime_candidate ? h(Badge, { variant: 'warning' }, () => t('studentAttendance.attendances.overtimeCandidate')) : null,
    ]),
  },
  {
    id: 'actions',
    header: t('studentAttendance.attendances.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, { variant: 'outline', size: 'icon', title: t('studentAttendance.attendances.index.viewDetail'), onClick: () => openDetail(row.original) },
        () => h(Eye, { class: 'w-4 h-4 text-slate-600' })),
      canValidate.value && row.original.verification_status === 'Pending' && !isVoidedLeave(row.original) && h(Button, {
        variant: 'outline', size: 'icon', title: t('studentAttendance.attendances.index.validate'), onClick: () => openVerify(row.original)
      }, () => h(CheckCircle, { class: 'w-4 h-4 text-teal-600' })),
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('studentAttendance.attendances.index.title')"
      :subtitle="isStudent ? t('studentAttendance.attendances.index.subtitleStudent') : t('studentAttendance.attendances.index.subtitleStaff')"
      :icon="CalendarCheck"
    >
      <template #action>
        <div class="flex flex-wrap gap-2">
          <Button v-if="canCheckIn" variant="navy" @click="router.push({ name: 'student.attendances.today' })">
            <Camera class="w-4 h-4" /> {{ t('studentAttendance.attendances.index.checkInToday') }}
          </Button>
          <Button v-if="canManualInput" :variant="canCheckIn ? 'outline' : 'navy'" @click="showManualDialog = true">
            <Plus class="w-4 h-4" /> {{ t('studentAttendance.attendances.index.manualInput') }}
          </Button>
          <Button v-if="canExport" variant="gradientTeal" @click="showExport = true">
            <Download class="w-4 h-4" /> {{ t('studentAttendance.attendances.index.export') }}
          </Button>
          <Button v-if="canExportPdf" variant="gradientTeal" :disabled="isExportingPdf" @click="exportPdf(pdfParams)">
            <Loader2 v-if="isExportingPdf" class="w-4 h-4 animate-spin" />
            <FileDown v-else class="w-4 h-4" />
            {{ t('studentAttendance.attendances.index.exportPdf') }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <BulkActionBar v-if="canValidate" :count="selectedIds.length" :limit-reached="selection.limitReached.value" @clear="selection.clear">
      <Button variant="navy" @click="openBulkVerify">
        <CheckCircle class="w-4 h-4" /> {{ t('studentAttendance.attendances.index.verifySelected') }}
      </Button>
    </BulkActionBar>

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
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            v-if="academicYears.length || periods.length"
            :academic-years="academicYears"
            :periods="periods"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="periodId"
            @update:period-id="resetPage"
          />

          <PlacementFilter
            v-if="showPlacementFilter"
            :options="placementOptions"
            v-model:placement-id="placementId"
            @update:placement-id="resetPage"
          />

          <Input v-model="search" :placeholder="t('studentAttendance.attendances.index.searchPlaceholder')" />
          <div>
            <label class="text-xs font-medium text-slate-600" for="attendance-history-start">{{ t('studentAttendance.attendances.index.startDate') }}</label>
            <DateInput id="attendance-history-start" v-model="startDate" @update:model-value="resetPage" />
          </div>
          <div>
            <label class="text-xs font-medium text-slate-600" for="attendance-history-end">{{ t('studentAttendance.attendances.index.endDate') }}</label>
            <DateInput id="attendance-history-end" v-model="endDate" :min="startDate || undefined" @update:model-value="resetPage" />
          </div>
          <template #messages>
            <p v-if="dateRangeError" class="text-xs text-red-600">{{ dateRangeError }}</p>
          </template>
        </FilterContainer>
      </template>
    </BaseTable>

    <VerifyAttendanceDialog
      v-if="canValidate"
      v-model:open="showVerifyDialog"
      :attendance="selectedAttendance"
      :bulk-ids="isBulkVerify ? selectedIds : []"
      @verified="handleVerified"
    />
    <BulkResultDialog
      v-model:open="showResult"
      :title="t('ui.bulk.verifyResultTitle')"      :result="bulkResult"
    />
    <ManualAttendanceDialog v-if="canManualInput" v-model:open="showManualDialog" />
    <ExportAttendanceDialog v-if="canExport" v-model:open="showExport" :filters="exportFilters" />
    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>
