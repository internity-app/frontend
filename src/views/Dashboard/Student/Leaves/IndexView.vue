<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { toast } from '@/lib/toast';
import { usePagination } from '@/composables/Common/usePagination';
import { useBulkSelection } from '@/composables/Common/useBulkSelection';
import PageHeader from '@/components/shared/PageHeader.vue';
import BulkActionBar from '@/components/shared/BulkActionBar.vue';
import BulkResultDialog from '@/components/shared/BulkResultDialog.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useStudentLeavesQuery } from '@/hooks/Student/Leaves/leave.queries';
import { useDeleteStudentLeaveMutation, useExportLeavesMutation } from '@/hooks/Student/Leaves/leave.mutations';
import ExportFormatMenu from '@/components/shared/ExportFormatMenu.vue';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import VerifyLeaveDialog from './_components/VerifyLeaveDialog.vue';
import { LEAVE_STATUS_ICON, LEAVE_TYPE_BADGE, formatLeavePeriod, getLeaveStatusVariant } from '@/lib/display';
import { CalendarOff, Plus, Eye, Edit, Trash2, CheckCircle, Paperclip } from '@lucide/vue';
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

const needsCompanyApproval = (leave: Leave): boolean => leave.internship_placement?.placement_type === 'Industry';

const isLeaveAwaitingVerification = (leave: Leave, isCompanyReviewer: boolean): boolean =>
  isCompanyReviewer
    ? needsCompanyApproval(leave) && leave.company_approval_status === 'Pending'
    : leave.school_approval_status === 'Pending';

const isLeaveFullyApproved = (leave: Leave): boolean =>
  leave.school_approval_status === 'Approved' && (!needsCompanyApproval(leave) || leave.company_approval_status === 'Approved');

const isLeaveEditable = (leave: Leave): boolean =>
  leave.school_approval_status === 'Pending' && (!needsCompanyApproval(leave) || leave.company_approval_status === 'Pending');

const isStudent = computed(() => authStore.hasRoleType('Student'));
const isGuardian = computed(() => authStore.hasRoleType('Guardian'));
const subtitle = computed(() => {
  if (isStudent.value) return t('studentServices.leaves.index.subtitleStudent');
  if (isGuardian.value) return t('studentServices.leaves.index.subtitleGuardian');
  return t('studentServices.leaves.index.subtitleReviewer');
});
const canCreate = computed(() => authStore.hasPermission('leaves:create'));
const canManageOwnRows = computed(() => isStudent.value || isGuardian.value || authStore.hasPermission('leaves:scope-school'));
const canUpdate = computed(() => canManageOwnRows.value && authStore.hasPermission('leaves:update'));
const canDelete = computed(() => authStore.hasPermission('leaves:delete'));
const canCancelRow = (leave: Leave) => canDelete.value && (canManageOwnRows.value || leave.created_by === authStore.user?.id);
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
watch(isDateRangeValid, (valid) => {
  if (!valid) toast.error(t('studentServices.leaves.index.dateRangeError'));
});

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
const isSelectableLeave = (leave: Leave) => isLeaveAwaitingVerification(leave, isCompanyReviewer.value);
const selectableIds = computed(() => leaves.value.filter(isSelectableLeave).map((l) => l.id));
const allSelected = computed(() => selectableIds.value.length > 0 && selectableIds.value.every(selection.isSelected));
const someSelected = computed(() => !allSelected.value && selectableIds.value.some(selection.isSelected));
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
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
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead v-if="canVerify" class="w-10 text-center">
                <input
                  type="checkbox"
                  class="size-4 cursor-pointer rounded border-slate-300 text-teal-internity focus:ring-teal-internity disabled:cursor-not-allowed disabled:opacity-40"
                  :checked="allSelected"
                  :indeterminate="someSelected"
                  :disabled="selectableIds.length === 0"
                  :title="t('studentServices.leaves.index.selectAllPending')"
                  @change="selection.toggleAll(selectableIds)"
                />
              </TableHead>
              <TableHead class="text-center">{{ t('studentServices.leaves.index.columns.number') }}</TableHead>
              <TableHead v-if="!isStudent">{{ t('studentServices.leaves.index.columns.student') }}</TableHead>
              <TableHead>{{ t('studentServices.leaves.index.columns.placement') }}</TableHead>
              <TableHead>{{ t('studentServices.leaves.index.columns.typeAndTime') }}</TableHead>
              <TableHead>{{ t('studentServices.leaves.index.columns.reason') }}</TableHead>
              <TableHead>{{ t('studentServices.leaves.index.columns.school') }}</TableHead>
              <TableHead>{{ t('studentServices.leaves.index.columns.company') }}</TableHead>
              <TableHead>{{ t('studentServices.leaves.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="leaves.length">
              <TableRow v-for="(row, idx) in leaves" :key="row.id">
                <TableCell v-if="canVerify" class="text-center">
                  <input
                    v-if="isSelectableLeave(row)"
                    type="checkbox"
                    class="size-4 cursor-pointer rounded border-slate-300 text-teal-internity focus:ring-teal-internity disabled:cursor-not-allowed disabled:opacity-40"
                    :checked="selection.isSelected(row.id)"
                    :disabled="!selection.canSelect(row.id)"
                    @change="selection.toggle(row.id)"
                  />
                </TableCell>
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell v-if="!isStudent">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-bold text-navy-internity">{{ row.internship_placement?.student?.full_name || '-' }}</span>
                    <span v-if="row.internship_placement?.student?.student_number" class="flex gap-1.5 text-xs">
                      <span class="text-slate-400">{{ t('ui.studentIdentity.nis') }}</span>
                      <span class="text-slate-600">{{ row.internship_placement.student.student_number }}</span>
                    </span>
                    <span v-if="row.internship_placement?.student?.class?.name" class="flex gap-1.5 text-xs">
                      <span class="text-slate-400">{{ t('ui.studentIdentity.class') }}</span>
                      <span class="text-slate-600">{{ row.internship_placement.student.class.name }}</span>
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ row.internship_placement?.company?.name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <Badge :variant="LEAVE_TYPE_BADGE[row.leave_type].variant" class="gap-1.5 self-start px-2.5 py-1">
                      <component :is="LEAVE_TYPE_BADGE[row.leave_type].icon" class="w-3.5 h-3.5" />
                      {{ typeLabel(row.leave_type) }}
                    </Badge>
                    <span class="mt-1 text-xs text-slate-600">{{ formatLeavePeriod(row) }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex max-w-xs items-start gap-1">
                    <p class="line-clamp-2 text-sm text-slate-600">{{ row.reason || '-' }}</p>
                    <Paperclip v-if="row.attachments.length > 0" class="mt-0.5 w-3.5 h-3.5 shrink-0 text-slate-400" />
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="getLeaveStatusVariant(row.school_approval_status)" class="gap-1.5 px-2.5 py-1">
                    <component :is="LEAVE_STATUS_ICON[row.school_approval_status]" class="w-3.5 h-3.5" />
                    {{ statusLabel(row.school_approval_status) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge v-if="needsCompanyApproval(row)" :variant="getLeaveStatusVariant(row.company_approval_status)" class="gap-1.5 px-2.5 py-1">
                    <component :is="LEAVE_STATUS_ICON[row.company_approval_status]" class="w-3.5 h-3.5" />
                    {{ statusLabel(row.company_approval_status) }}
                  </Badge>
                  <Badge v-else variant="outline" class="px-2.5 py-1">{{ t('studentServices.leaves.notRequired') }}</Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('studentServices.leaves.index.actions.view')"
                      @click="openDetail(row)"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canVerify && isLeaveAwaitingVerification(row, isCompanyReviewer)"
                      variant="outline"
                      size="icon"
                      :title="t('studentServices.leaves.index.actions.verify')"
                      @click="openVerify(row)"
                    >
                      <CheckCircle class="w-4 h-4 text-teal-internity" />
                    </Button>
                    <Button
                      v-if="canUpdate && isLeaveEditable(row)"
                      variant="outline"
                      size="icon"
                      :title="t('studentServices.leaves.index.actions.edit')"
                      @click="router.push({ name: 'student.leaves.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canCancelRow(row)"
                      variant="destructive"
                      size="icon"
                      :title="t('studentServices.leaves.index.actions.cancel')"
                      :disabled="isDeleting"
                      @click="handleDelete(row)"
                    >
                      <Trash2 class="w-4 h-4" />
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

    <VerifyLeaveDialog
      v-if="canVerify"
      v-model:open="showVerifyDialog"
      :leave="selectedLeave"
      :bulk-ids="isBulkVerify ? selectedIds : []"
      @verified="handleVerified"
    />
    <BulkResultDialog
      v-model:open="showResult"
      :title="t('ui.bulk.verifyResultTitle')"
      :result="bulkResult"
    />
  </div>
</template>
