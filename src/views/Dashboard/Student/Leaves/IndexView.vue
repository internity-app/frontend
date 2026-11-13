<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { usePagination } from '@/composables/Common/usePagination';
import { bulkSelectColumn, useBulkSelection } from '@/composables/Common/useBulkSelection';
import PageHeader from '@/components/ui/PageHeader.vue';
import BulkActionBar from '@/components/ui/BulkActionBar.vue';
import BulkResultDialog from '@/components/ui/BulkResultDialog.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStudentLeavesQuery } from '@/hooks/Student/Leaves/leave.queries';
import { useDeleteStudentLeaveMutation, useExportLeavesMutation } from '@/hooks/Student/Leaves/leave.mutations';
import ExportFormatMenu from '@/components/ui/ExportFormatMenu.vue';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import VerifyLeaveDialog from './_components/VerifyLeaveDialog.vue';
import { LEAVE_STATUS_ICON, LEAVE_TYPE_BADGE, formatLeavePeriod, getLeaveStatusVariant, isLeaveAwaitingVerification, isLeaveEditable, isLeaveFullyApproved, needsCompanyApproval } from './_components/leaveHelpers';
import { CalendarOff, Plus, Eye, Edit, Trash2, CheckCircle, Paperclip } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import { LEAVE_APPROVAL_STATUS_OPTIONS } from '@/types/Student/Leaves/leave';
import type { BulkResult, ReportExportFormat } from '@/types/api';
import type { Leave, LeaveApprovalStatus, LeaveFilters, LeaveType } from '@/types/Student/Leaves/leave';

const { t, te } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const statusLabel = (status: LeaveApprovalStatus) => {
  const key = `studentServices.leaves.status.${status}`;
  return te(key) ? t(key) : status;
};
const typeLabel = (type: LeaveType) => {
  const key = `studentServices.leaves.type.${type}`;
  return te(key) ? t(key) : type;
};

const isStudent = computed(() => authStore.hasRoleType('Student'));
const isGuardian = computed(() => authStore.hasRoleType('Guardian'));
const subtitle = computed(() => {
  if (isStudent.value) return t('studentServices.leaves.index.subtitleStudent');
  if (isGuardian.value) return t('studentServices.leaves.index.subtitleGuardian');
  return t('studentServices.leaves.index.subtitleReviewer');
});
const canCreate = computed(() => authStore.hasPermission('leaves:create'));
/**
 * Backend (LeaveService::updateLeave) hanya mengizinkan pemilik izin (siswa/wali) atau pemegang leaves:scope-school,
 * sedangkan hapus/batal (LeaveController::destroy + LeaveService::deleteLeave) juga mengizinkan pembimbing
 * sekolah/perusahaan, jadi tombol hapus cukup memakai leaves:delete.
 */
const canManageOwnRows = computed(() => isStudent.value || isGuardian.value || authStore.hasPermission('leaves:scope-school'));
const canUpdate = computed(() => canManageOwnRows.value && authStore.hasPermission('leaves:update'));
const canDelete = computed(() => authStore.hasPermission('leaves:delete'));
const canVerify = computed(() => authStore.hasPermission('leaves:approve'));
const canExport = computed(() => authStore.hasPermission('leaves:export'));
const isCompanyReviewer = computed(() => authStore.hasRoleType('Company'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const academicYearId = ref<number | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const schoolStatus = ref<LeaveApprovalStatus | undefined>(undefined);
const companyStatus = ref<LeaveApprovalStatus | undefined>(undefined);
const startDate = ref('');
const endDate = ref('');

const isDateRangeValid = computed(() => !startDate.value || !endDate.value || endDate.value >= startDate.value);
const dateRangeError = computed(() => (isDateRangeValid.value ? '' : t('studentServices.leaves.index.dateRangeError')));

const queryFilters = computed<LeaveFilters>(() => {
  const f: LeaveFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (periodId.value) f.internship_period_id = periodId.value;
  if (schoolStatus.value) f.school_approval_status = schoolStatus.value;
  if (companyStatus.value) f.company_approval_status = companyStatus.value;
  if (isDateRangeValid.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

const { data, isLoading } = useStudentLeavesQuery(queryFilters);
const { mutate: deleteLeave, isPending: isDeleting } = useDeleteStudentLeaveMutation();
const { mutate: exportLeaves, isPending: isExporting } = useExportLeavesMutation();

const handleExport = (format: ReportExportFormat) => {
  const { page, per_page, ...activeFilters } = queryFilters.value;
  exportLeaves({ ...activeFilters, format });
};

const canReadPlacementOptions = computed(() => authStore.hasPermission('placements:read'));
const { data: placementOptions } = canReadPlacementOptions.value ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };
const academicYears = computed(() => placementOptions.value?.data?.academic_years ?? []);
const periods = computed(() => placementOptions.value?.data?.internship_periods ?? []);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' ||
  schoolStatus.value !== undefined ||
  companyStatus.value !== undefined ||
  startDate.value !== '' ||
  endDate.value !== ''
);

watch(debouncedSearch, resetPage);

const handleResetFilters = () => {
  search.value = '';
  academicYearId.value = undefined;
  periodId.value = undefined;
  schoolStatus.value = undefined;
  companyStatus.value = undefined;
  startDate.value = '';
  endDate.value = '';
  resetPage();
};

const showVerifyDialog = ref(false);
const selectedLeave = ref<Leave | null>(null);

const openDetail = (leave: Leave) => {
  router.push({ name: 'student.leaves.detail', params: { id: leave.id } });
};

const leaves = computed<Leave[]>(() => data.value?.data?.data ?? []);
const selection = useBulkSelection();
const { selectedIds } = selection;
const isBulkVerify = ref(false);
const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

watch(queryFilters, selection.clear);

const openVerify = (leave: Leave) => {
  selectedLeave.value = leave;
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

const handleDelete = (leave: Leave) => {
  confirmThen({
    title: t('studentServices.leaves.index.cancelTitle'),
    message: t(
      isLeaveFullyApproved(leave) ? 'studentServices.leaves.index.cancelApprovedMessage' : 'studentServices.leaves.index.cancelMessage',
      { type: typeLabel(leave.leave_type), period: formatLeavePeriod(leave) },
    ),
  }, () => deleteLeave(leave.id));
};

const renderStatusBadge = (status: LeaveApprovalStatus) =>
  h(Badge, { variant: getLeaveStatusVariant(status), class: 'gap-1.5 px-2.5 py-1' }, () => [
    h(LEAVE_STATUS_ICON[status], { class: 'w-3.5 h-3.5' }),
    statusLabel(status),
  ]);

const columns = computed<ColumnDef<Leave>[]>(() => [
  ...(canVerify.value ? [bulkSelectColumn<Leave>({
    selection,
    rows: () => leaves.value,
    title: t('studentServices.leaves.index.selectAllPending'),
    isSelectable: (leave) => isLeaveAwaitingVerification(leave, isCompanyReviewer.value)
  })] : []),
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('studentServices.leaves.index.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  ...(isStudent.value ? [] : [{
    id: 'student',
    header: t('studentServices.leaves.index.columns.student'),
    cell: ({ row }: { row: { original: Leave } }) => h('div', { class: 'flex flex-col gap-0.5' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.internship_placement?.student?.full_name || '-'),
      ...[
        { label: t('ui.studentIdentity.nis'), value: row.original.internship_placement?.student?.student_number },
        { label: t('ui.studentIdentity.class'), value: row.original.internship_placement?.student?.class?.name },
      ].filter((fact) => !!fact.value).map((fact) => h('span', { class: 'flex gap-1.5 text-xs' }, [
        h('span', { class: 'text-slate-400' }, fact.label),
        h('span', { class: 'text-slate-600' }, fact.value ?? ''),
      ])),
    ]),
  } satisfies ColumnDef<Leave>]),
  {
    id: 'placement',
    header: t('studentServices.leaves.index.columns.placement'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, row.original.internship_placement?.company?.name || '-'),
  },
  {
    id: 'leave_type',
    header: t('studentServices.leaves.index.columns.typeAndTime'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h(Badge, { variant: LEAVE_TYPE_BADGE[row.original.leave_type].variant, class: 'self-start gap-1.5 px-2.5 py-1' }, () => [
        h(LEAVE_TYPE_BADGE[row.original.leave_type].icon, { class: 'w-3.5 h-3.5' }),
        typeLabel(row.original.leave_type),
      ]),
      h('span', { class: 'mt-1 text-xs text-slate-600' }, formatLeavePeriod(row.original)),
    ]),
  },
  {
    id: 'reason',
    header: t('studentServices.leaves.index.columns.reason'),
    cell: ({ row }) => h('div', { class: 'flex items-start gap-1 max-w-xs' }, [
      h('p', { class: 'text-sm text-slate-600 line-clamp-2' }, row.original.reason || '-'),
      row.original.attachments.length > 0 ? h(Paperclip, { class: 'w-3.5 h-3.5 shrink-0 text-slate-400 mt-0.5' }) : null,
    ]),
  },
  {
    id: 'school_status',
    header: t('studentServices.leaves.index.columns.school'),
    cell: ({ row }) => renderStatusBadge(row.original.school_approval_status),
  },
  {
    id: 'company_status',
    header: t('studentServices.leaves.index.columns.company'),
    cell: ({ row }) => needsCompanyApproval(row.original)
      ? renderStatusBadge(row.original.company_approval_status)
      : h(Badge, { variant: 'outline', class: 'px-2.5 py-1' }, () => t('studentServices.leaves.notRequired')),
  },
  {
    id: 'actions',
    header: t('studentServices.leaves.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, { variant: 'outline', size: 'icon', title: t('studentServices.leaves.index.actions.view'), onClick: () => openDetail(row.original) },
        () => h(Eye, { class: 'w-4 h-4 text-slate-600' })),
      canVerify.value && isLeaveAwaitingVerification(row.original, isCompanyReviewer.value) && h(Button, { variant: 'outline', size: 'icon', title: t('studentServices.leaves.index.actions.verify'), onClick: () => openVerify(row.original) },
        () => h(CheckCircle, { class: 'w-4 h-4 text-teal-600' })),
      canUpdate.value && isLeaveEditable(row.original) && h(Button, {
        variant: 'outline', size: 'icon', title: t('studentServices.leaves.index.actions.edit'),
        onClick: () => router.push({ name: 'student.leaves.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
      canDelete.value && h(Button, {
        variant: 'destructive', size: 'icon', title: t('studentServices.leaves.index.actions.cancel'), disabled: isDeleting.value,
        onClick: () => handleDelete(row.original)
      }, () => h(Trash2, { class: 'w-4 h-4' })),
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('studentServices.leaves.index.title')"
      :subtitle="subtitle"
      :icon="CalendarOff"
    >
      <template #action>
        <ExportFormatMenu v-if="canExport" :label="t('studentServices.leaves.index.export')" :loading="isExporting" @select="handleExport" />
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'student.leaves.create' })">
          <Plus class="w-4 h-4" /> {{ t('studentServices.leaves.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <BulkActionBar v-if="canVerify" :count="selectedIds.length" :limit-reached="selection.limitReached.value" @clear="selection.clear">
      <Button variant="navy" @click="openBulkVerify">
        <CheckCircle class="w-4 h-4" /> {{ t('studentServices.leaves.index.verifySelected') }}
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
            v-if="canReadPlacementOptions && (academicYears.length || periods.length)"
            :academic-years="academicYears"
            :periods="periods"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="periodId"
            @update:period-id="resetPage"
          />

          <Input v-model="search" :placeholder="t('studentServices.leaves.index.searchPlaceholder')" />

          <Select
            :model-value="schoolStatus ?? 'all'"
            @update:model-value="(v) => { schoolStatus = v === 'all' ? undefined : (v as LeaveApprovalStatus); resetPage(); }"
          >
            <SelectTrigger><SelectValue :placeholder="t('studentServices.leaves.index.schoolApproval')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('studentServices.leaves.index.allSchoolApproval') }}</SelectItem>
              <SelectItem v-for="st in LEAVE_APPROVAL_STATUS_OPTIONS" :key="st" :value="st">{{ statusLabel(st) }}</SelectItem>
            </SelectContent>
          </Select>

          <Select
            :model-value="companyStatus ?? 'all'"
            @update:model-value="(v) => { companyStatus = v === 'all' ? undefined : (v as LeaveApprovalStatus); resetPage(); }"
          >
            <SelectTrigger><SelectValue :placeholder="t('studentServices.leaves.index.companyApproval')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('studentServices.leaves.index.allCompanyApproval') }}</SelectItem>
              <SelectItem v-for="st in LEAVE_APPROVAL_STATUS_OPTIONS" :key="st" :value="st">{{ statusLabel(st) }}</SelectItem>
            </SelectContent>
          </Select>

          <div>
            <label class="text-xs font-medium text-slate-600" for="leave-start-date">{{ t('studentServices.leaves.index.startDate') }}</label>
            <DateInput id="leave-start-date" v-model="startDate" @update:model-value="resetPage" />
          </div>
          <div>
            <label class="text-xs font-medium text-slate-600" for="leave-end-date">{{ t('studentServices.leaves.index.endDate') }}</label>
            <DateInput id="leave-end-date" v-model="endDate" :min="startDate || undefined" @update:model-value="resetPage" />
          </div>
          <template #messages>
            <p v-if="dateRangeError" class="text-xs text-red-600">{{ dateRangeError }}</p>
          </template>
        </FilterContainer>
      </template>
    </BaseTable>

    <VerifyLeaveDialog
      v-if="canVerify"
      v-model:open="showVerifyDialog"
      :leave="selectedLeave"
      :bulk-ids="isBulkVerify ? selectedIds : []"
      @verified="handleVerified"
    />
    <BulkResultDialog
      v-model:open="showResult"
      :title="t('ui.bulk.verifyResultTitle')"      :result="bulkResult"
    />
  </div>
</template>
