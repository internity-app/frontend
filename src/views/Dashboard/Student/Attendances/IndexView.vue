<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/lib/stores/auth';
import { toast } from '@/lib/toast';
import PlacementOptionSelect from '@/components/ui/async-select/PlacementOptionSelect.vue';
import MajorOptionSelect from '@/components/ui/async-select/MajorOptionSelect.vue';
import ClassOptionSelect from '@/components/ui/async-select/ClassOptionSelect.vue';
import BranchOptionSelect from '@/components/ui/async-select/BranchOptionSelect.vue';
import { usePagination } from '@/composables/Common/usePagination';
import { useBulkSelection } from '@/composables/Common/useBulkSelection';
import PageHeader from '@/components/shared/PageHeader.vue';
import BulkActionBar from '@/components/shared/BulkActionBar.vue';
import BulkResultDialog from '@/components/shared/BulkResultDialog.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import PlacementFilter from '@/components/shared/PlacementFilter.vue';
import { useOwnActivePlacementsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import ImagePreviewDialog from '@/components/shared/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import type { PreviewImage } from '@/types/Common/imagePreview';
import { useAttendancesQuery, useAttendanceFilterOptionsQuery } from '@/hooks/Student/Attendances/attendance.queries';
import { useExportStudentAttendancePdfMutation } from '@/hooks/Student/Attendances/attendance.mutations';
import VerifyAttendanceDialog from './_components/VerifyAttendanceDialog.vue';
import ManualAttendanceDialog from './_components/ManualAttendanceDialog.vue';
import { formatDateWithWeekday, formatTime } from '@/lib/date';
import { LOCATION_BADGE, getAttendanceLabel } from '@/lib/display';
import { CalendarCheck, Camera, CircleAlert, CircleCheck, Eye, FileDown, Loader2, Plus, CheckCircle, TriangleAlert } from '@lucide/vue';
import {
  ATTENDANCE_STATUS_VARIANTS,
  ATTENDANCE_VERIFICATION_VARIANTS,
} from '@/types/Student/Attendances/attendance';
import type {
  Attendance,
  AttendanceExportPdfParams,
  AttendanceFilterOptionsParams,
  AttendanceFilters,
  AttendanceLocation,
  AttendanceStatus,
} from '@/types/Student/Attendances/attendance';
import type { BulkResult } from '@/types/api';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const isStudent = computed(() => authStore.hasRoleType('Student'));
const canCheckIn = computed(() => isStudent.value && authStore.hasPermission('attendances:create'));
const canValidate = computed(() => authStore.hasPermission('validate-attendances:approve'));
const isVoidedLeave = (attendance: Attendance) =>
  attendance.attendance_status === 'Leave' || attendance.voided_attendance_snapshot !== null;

const canManualInput = computed(() =>
  canValidate.value && authStore.hasPermission(authStore.isCompanyUser ? 'mentor-allocations:read' : 'placements:read')
);

const canExportPdf = computed(() => isStudent.value && authStore.hasPermission('attendances:export'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const academicYearId = ref<number | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const placementId = ref<number | undefined>(undefined);
const startDate = ref('');
const endDate = ref('');
const statusFilter = ref<AttendanceStatus | 'all'>('all');
const majorId = ref<number | undefined>(undefined);
const classId = ref<number | undefined>(undefined);
const companyId = ref<number | undefined>(undefined);
const branchId = ref<number | undefined>(undefined);

const isDateRangeValid = computed(() => !startDate.value || !endDate.value || endDate.value >= startDate.value);
watch(isDateRangeValid, (valid) => {
  if (!valid) toast.error(t('studentAttendance.attendances.index.dateRangeError'));
});

const isCompanyUser = computed(() => authStore.isCompanyUser);
const canFilterClass = computed(() => !isStudent.value && !isCompanyUser.value && authStore.hasPermission('classes:read'));
const canFilterCompany = computed(() => !isStudent.value && !isCompanyUser.value && authStore.hasPermission('placements:read'));
const canFilterBranch = computed(() => isCompanyUser.value && authStore.hasPermission('company-branches:read'));

const handleMajorChange = () => {
  classId.value = undefined;
  resetPage();
};

const queryFilters = computed<AttendanceFilters>(() => {
  const f: AttendanceFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (periodId.value) f.internship_period_id = periodId.value;
  if (placementId.value) f.internship_placement_id = placementId.value;
  if (majorId.value) f.major_id = majorId.value;
  if (classId.value) f.class_id = classId.value;
  if (companyId.value) f.company_id = companyId.value;
  if (branchId.value) f.company_branch_id = branchId.value;
  if (statusFilter.value !== 'all') f.status = statusFilter.value;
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

const optionParams = computed<AttendanceFilterOptionsParams>(() => ({}));

const { data, isLoading } = useAttendancesQuery(queryFilters);
const { data: filterOptions } = useAttendanceFilterOptionsQuery(optionParams);
const academicYears = computed(() => filterOptions.value?.data?.academic_years ?? []);
const periods = computed(() => filterOptions.value?.data?.internship_periods ?? []);
const DEFAULT_ATTENDANCE_STATUSES: AttendanceStatus[] = ['Present', 'Late', 'Absent', 'Leave', 'Compensation'];
const statusOptions = computed(() =>
  (filterOptions.value?.data?.statuses.map((item) => item.value) ?? DEFAULT_ATTENDANCE_STATUSES).map((value) => ({
    value,
    label: getAttendanceLabel('status', value),
  })),
);

const { options: placementOptions } = authStore.hasPermission('placements:read') ? useOwnActivePlacementsQuery() : { options: computed(() => []) };
const showPlacementFilter = computed(() => isStudent.value && placementOptions.value.length > 1);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' ||
  statusFilter.value !== 'all' ||
  placementId.value !== undefined ||
  majorId.value !== undefined ||
  classId.value !== undefined ||
  companyId.value !== undefined ||
  branchId.value !== undefined ||
  startDate.value !== '' ||
  endDate.value !== ''
);

watch(debouncedSearch, resetPage);

const handleResetFilters = () => {
  search.value = '';
  academicYearId.value = undefined;
  periodId.value = undefined;
  placementId.value = undefined;
  majorId.value = undefined;
  classId.value = undefined;
  companyId.value = undefined;
  branchId.value = undefined;
  statusFilter.value = 'all';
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
const isSelectableAttendance = (attendance: Attendance) => attendance.verification_status === 'Pending' && !isVoidedLeave(attendance);
const selectableIds = computed(() => attendances.value.filter(isSelectableAttendance).map((a) => a.id));
const allSelected = computed(() => selectableIds.value.length > 0 && selectableIds.value.every(selection.isSelected));
const someSelected = computed(() => !allSelected.value && selectableIds.value.some(selection.isSelected));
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

const openPhotoPreview = (attendance: Attendance, kind: 'in' | 'out') => {
  const photos = attendancePhotos(attendance);
  const index = kind === 'in' ? 0 : photos.length - 1;
  showPreview(photos, index);
};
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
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

          <Select v-model="statusFilter" @update:model-value="resetPage">
            <SelectTrigger>
              <SelectValue :placeholder="t('studentAttendance.attendances.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('studentAttendance.attendances.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="option in statusOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </SelectItem>
            </SelectContent>
          </Select>

          <MajorOptionSelect
            v-if="canFilterClass"
            v-model="majorId"
            :placeholder="t('schoolReports.shared.major')"
            @update:model-value="handleMajorChange"
          />

          <ClassOptionSelect
            v-if="canFilterClass"
            v-model="classId"
            :major-id="majorId"
            :placeholder="t('schoolReports.shared.class')"
            @update:model-value="resetPage"
          />

          <PlacementOptionSelect
            v-if="canFilterCompany"
            v-model="companyId"
            kind="company"
            :placeholder="t('schoolReports.shared.company')"
            @update:model-value="resetPage"
          />

          <BranchOptionSelect
            v-if="canFilterBranch"
            v-model="branchId"
            :placeholder="t('studentAttendance.attendances.index.branchFilter')"
            @update:model-value="resetPage"
          />

          <div class="filter-date-pair">
            <DateInput
              id="attendance-history-start"
              v-model="startDate"
              :prefix="t('studentAttendance.attendances.index.startDate')"
              @update:model-value="resetPage"
            />
            <DateInput
              id="attendance-history-end"
              v-model="endDate"
              :min="startDate || undefined"
              :prefix="t('studentAttendance.attendances.index.endDate')"
              @update:model-value="resetPage"
            />
          </div>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead v-if="canValidate" class="w-10 text-center">
                <Checkbox
                  :model-value="allSelected"
                  :indeterminate="someSelected"
                  :disabled="selectableIds.length === 0"
                  :title="t('studentAttendance.attendances.index.selectAllPending')"
                  @update:model-value="selection.toggleAll(selectableIds)"
                />
              </TableHead>
              <TableHead class="text-center">{{ t('studentAttendance.attendances.index.columns.no') }}</TableHead>
              <TableHead v-if="!isStudent">{{ t('studentAttendance.attendances.index.columns.student') }}</TableHead>
              <TableHead>{{ t('studentAttendance.attendances.index.columns.dateLocation') }}</TableHead>
              <TableHead>{{ t('studentAttendance.attendances.index.columns.checkIn') }}</TableHead>
              <TableHead>{{ t('studentAttendance.attendances.index.columns.checkOut') }}</TableHead>
              <TableHead>{{ t('studentAttendance.attendances.index.columns.attendance') }}</TableHead>
              <TableHead>{{ t('studentAttendance.attendances.index.columns.verification') }}</TableHead>
              <TableHead>{{ t('studentAttendance.attendances.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="attendances.length">
              <TableRow v-for="(row, idx) in attendances" :key="row.id">
                <TableCell v-if="canValidate" class="text-center">
                  <Checkbox
                    v-if="isSelectableAttendance(row)"
                    :model-value="selection.isSelected(row.id)"
                    :disabled="!selection.canSelect(row.id)"
                    @update:model-value="selection.toggle(row.id)"
                  />
                </TableCell>
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell v-if="!isStudent">
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.internship_placement?.student?.full_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.internship_placement?.student?.class?.name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.internship_placement?.company_branch?.name || row.internship_placement?.company?.name || '' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col gap-1">
                    <span class="whitespace-nowrap text-sm font-semibold text-navy-internity">
                      {{ formatDateWithWeekday(row.attendance_date ?? row.created_at) }}
                    </span>
                    <div class="flex flex-wrap items-center gap-1.5">
                      <Badge
                        v-if="row.attendance_location && LOCATION_BADGE[row.attendance_location]"
                        :variant="LOCATION_BADGE[row.attendance_location].variant"
                        class="gap-1.5 px-2.5 py-1"
                      >
                        <component :is="LOCATION_BADGE[row.attendance_location as AttendanceLocation].icon" class="w-3.5 h-3.5" />
                        {{ getAttendanceLabel('location', row.attendance_location as AttendanceLocation) }}
                      </Badge>
                      <Badge
                        v-if="row.distance_meter !== null && row.distance_meter !== undefined"
                        :variant="row.is_inside_geofence ? 'success' : 'warning'"
                        class="gap-1.5 px-2.5 py-1"
                      >
                        <CircleCheck v-if="row.is_inside_geofence" class="w-3.5 h-3.5" />
                        <CircleAlert v-else class="w-3.5 h-3.5" />
                        {{ row.is_inside_geofence ? t('studentAttendance.attendances.insideRadius') : t('studentAttendance.attendances.outsideRadius') }}
                      </Badge>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <button
                    v-if="row.check_in_file"
                    type="button"
                    :title="t('studentAttendance.attendances.index.checkInPhoto')"
                    class="cursor-pointer font-mono text-sm font-bold text-teal-internity underline decoration-dotted underline-offset-4"
                    @click="openPhotoPreview(row, 'in')"
                  >
                    {{ formatTime(row.check_in_at) || '-' }}
                  </button>
                  <span v-else class="font-mono text-sm font-bold text-teal-internity">
                    {{ formatTime(row.check_in_at) || '-' }}
                  </span>
                </TableCell>
                <TableCell>
                  <button
                    v-if="row.check_out_file"
                    type="button"
                    :title="t('studentAttendance.attendances.index.checkOutPhoto')"
                    class="cursor-pointer font-mono text-sm font-bold text-amber-600 underline decoration-dotted underline-offset-4"
                    @click="openPhotoPreview(row, 'out')"
                  >
                    {{ row.check_out_at ? formatTime(row.check_out_at) : t('studentAttendance.attendances.index.notYet') }}
                  </button>
                  <span v-else class="font-mono text-sm font-bold text-amber-600">
                    {{ row.check_out_at ? formatTime(row.check_out_at) : t('studentAttendance.attendances.index.notYet') }}
                  </span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col items-start gap-1">
                    <Badge v-if="row.attendance_status" :variant="ATTENDANCE_STATUS_VARIANTS[row.attendance_status]">
                      {{ getAttendanceLabel('status', row.attendance_status as string) }}
                    </Badge>
                    <span v-else class="text-sm text-slate-400">-</span>
                    <span v-if="row.is_mock_location" class="flex items-center gap-1 text-xs font-semibold text-red-600">
                      <TriangleAlert class="w-3 h-3" /> {{ t('studentAttendance.attendances.fakeGps') }}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col items-start gap-1">
                    <Badge v-if="row.verification_status" :variant="ATTENDANCE_VERIFICATION_VARIANTS[row.verification_status]">
                      {{ getAttendanceLabel('verification', row.verification_status as string) }}
                    </Badge>
                    <span v-else class="text-sm text-slate-400">-</span>
                    <Badge v-if="row.is_overtime" variant="teal">{{ t('studentAttendance.attendances.overtime') }}</Badge>
                    <Badge v-if="row.session_type === 'Overtime'" variant="tealOutline">{{ t('studentAttendance.attendances.sessionOvertime') }}</Badge>
                    <Badge v-if="row.is_overtime_candidate" variant="warning">{{ t('studentAttendance.attendances.overtimeCandidate') }}</Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('studentAttendance.attendances.index.viewDetail')"
                      @click="openDetail(row)"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canValidate && row.verification_status === 'Pending' && !isVoidedLeave(row)"
                      variant="outline"
                      size="icon"
                      :title="t('studentAttendance.attendances.index.validate')"
                      @click="openVerify(row)"
                    >
                      <CheckCircle class="w-4 h-4 text-teal-internity" />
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

    <VerifyAttendanceDialog
      v-if="canValidate"
      v-model:open="showVerifyDialog"
      :attendance="selectedAttendance"
      :bulk-ids="isBulkVerify ? selectedIds : []"
      @verified="handleVerified"
    />
    <BulkResultDialog
      v-model:open="showResult"
      :title="t('ui.bulk.verifyResultTitle')"
      :result="bulkResult"
    />
    <ManualAttendanceDialog v-if="canManualInput" v-model:open="showManualDialog" />
    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>
