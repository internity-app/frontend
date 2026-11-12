<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { formatDateLong } from '@/lib/date';
import { studentOptionDetails } from '@/lib/display';
import { usePagination } from '@/composables/Common/usePagination';
import { BULK_MAX_ITEMS, useBulkSelection } from '@/composables/Common/useBulkSelection';
import PageHeader from '@/components/ui/PageHeader.vue';
import BulkResultDialog from '@/components/ui/BulkResultDialog.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSchoolGuidanceEntriesQuery } from '@/hooks/School/GuidanceEntries/guidanceEntry.queries';
import { useStudentsQuery } from '@/hooks/School/Students/student.queries';
import BulkSignDialog from './_components/BulkSignDialog.vue';
import { BookOpenCheck, Eye, PenLine } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import type { BulkResult } from '@/types/api';
import type { GuidanceEntry } from '@/types/Student/GuidanceEntries/guidanceEntry';
import type { SchoolGuidanceEntryFilters } from '@/types/School/GuidanceEntries/guidanceEntry';
import type { StudentFilters } from '@/types/School/Students/student';

type SignedFilter = 'all' | 'signed' | 'unsigned';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canApprove = computed(() => authStore.hasPermission('guidance-journals:approve'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const startDate = ref('');
const endDate = ref('');
const signedFilter = ref<SignedFilter>('all');
const studentId = ref<number | null>(null);
const studentSearch = ref('');

const isDateRangeValid = computed(() => !startDate.value || !endDate.value || endDate.value >= startDate.value);
const dateRangeError = computed(() => (isDateRangeValid.value ? '' : t('guidanceJournal.filters.dateRangeError')));

const queryFilters = computed<SchoolGuidanceEntryFilters>(() => {
  const f: SchoolGuidanceEntryFilters = { page: pageIndex.value, per_page: perPage.value };
  if (studentId.value) f.student_id = studentId.value;
  if (signedFilter.value !== 'all') f.is_signed = signedFilter.value === 'signed';
  if (isDateRangeValid.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

const { data, isLoading } = useSchoolGuidanceEntriesQuery(queryFilters);

const canFilterStudent = authStore.hasPermission('students:read');
const studentQueryFilters = computed<StudentFilters>(() => ({ per_page: 20, search: studentSearch.value || undefined }));
const { data: studentsData, isFetching: isFetchingStudents } = canFilterStudent
  ? useStudentsQuery(studentQueryFilters)
  : { data: ref(undefined), isFetching: ref(false) };
const studentOptions = computed(() =>
  (studentsData.value?.data?.data ?? []).map((student) => ({
    value: student.id,
    label: student.full_name || '-',
    details: studentOptionDetails({ nis: student.student_number, className: student.class?.name, majorName: student.class?.major?.name }),
  }))
);

const entries = computed(() => data.value?.data?.data ?? []);

const selection = useBulkSelection();
const { selectedIds } = selection;
const selectableIds = computed(() => entries.value.filter((entry) => !entry.is_signed).map((entry) => entry.id));
const allSelected = computed(() => selectableIds.value.length > 0 && selectableIds.value.every(selection.isSelected));

watch(queryFilters, selection.clear);

const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

const handleSigned = (result: BulkResult) => {
  selection.clear();
  if (result.skipped.length > 0) {
    bulkResult.value = result;
    showResult.value = true;
  }
};

const hasActiveFilters = computed(() =>
  startDate.value !== '' || endDate.value !== '' || signedFilter.value !== 'all' || studentId.value !== null
);

const handleResetFilters = () => {
  startDate.value = '';
  endDate.value = '';
  signedFilter.value = 'all';
  studentId.value = null;
  resetPage();
};

const showBulkDialog = ref(false);

const checkboxClass = 'h-4 w-4 rounded border-slate-300 accent-navy-internity cursor-pointer';

const identityLine = (label: string, value: string | null | undefined) =>
  value ? h('span', { class: 'flex gap-1.5 text-xs' }, [h('span', { class: 'text-slate-400' }, label), h('span', { class: 'text-slate-600' }, value)]) : null;

const columns = computed<ColumnDef<GuidanceEntry>[]>(() => [
  ...(canApprove.value ? [{
    id: 'select',
    header: () => h('input', {
      type: 'checkbox',
      class: checkboxClass,
      checked: allSelected.value,
      disabled: selectableIds.value.length === 0,
      'aria-label': t('guidanceJournal.school.index.selectAll'),
      onChange: () => selection.toggleMany(selectableIds.value),
    }),
    cell: ({ row }: { row: { original: GuidanceEntry } }) => h('input', {
      type: 'checkbox',
      class: checkboxClass,
      checked: selection.isSelected(row.original.id),
      disabled: row.original.is_signed || (!selection.isSelected(row.original.id) && selection.limitReached.value),
      'aria-label': t('guidanceJournal.school.index.selectRow'),
      onChange: () => selection.toggle(row.original.id),
    }),
  } satisfies ColumnDef<GuidanceEntry>] : []),
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('guidanceJournal.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'student',
    header: t('guidanceJournal.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col gap-0.5' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student?.full_name || '-'),
      identityLine(t('ui.studentIdentity.nis'), row.original.student?.student_number),
      identityLine(t('ui.studentIdentity.class'), row.original.student?.class_name),
    ]),
  },
  {
    id: 'company',
    header: t('guidanceJournal.columns.company'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.company_name || '-'),
  },
  {
    id: 'entry_date',
    header: t('guidanceJournal.columns.date'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700 whitespace-nowrap' }, formatDateLong(row.original.entry_date)),
  },
  {
    id: 'student_note',
    header: t('guidanceJournal.columns.studentNote'),
    cell: ({ row }) => h('p', { class: 'max-w-xs text-sm text-slate-600 line-clamp-2' }, row.original.student_note || '-'),
  },
  {
    id: 'status',
    header: t('guidanceJournal.columns.status'),
    cell: ({ row }) => h(
      Badge,
      { variant: row.original.is_signed ? 'success' : 'warning', class: 'px-2.5 py-1' },
      () => (row.original.is_signed ? t('guidanceJournal.status.signed') : t('guidanceJournal.status.unsigned')),
    ),
  },
  {
    id: 'actions',
    header: t('guidanceJournal.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, {
        variant: 'outline', size: 'icon', title: t('guidanceJournal.actions.view'),
        onClick: () => router.push({ name: 'school.guidance-entries.detail', params: { id: row.original.id } }),
      }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' })),
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('guidanceJournal.school.index.title')"
      :subtitle="t('guidanceJournal.school.index.subtitle')"
      :icon="BookOpenCheck"
    >
      <template #action>
        <div class="flex flex-wrap items-center gap-3">
          <span v-if="canApprove && selection.limitReached.value" class="text-xs text-slate-600">{{ t('ui.bulk.limitReached', { max: BULK_MAX_ITEMS }) }}</span>
          <Button v-if="canApprove" variant="navy" :disabled="selectedIds.length === 0" @click="showBulkDialog = true">
            <PenLine class="w-4 h-4" />
            {{ t('guidanceJournal.school.index.signSelected', { count: selectedIds.length }) }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <BaseTable
      :columns="columns"
      :data="entries"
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
          <AsyncSelect
            v-if="canFilterStudent"
            v-model:search="studentSearch"
            :model-value="studentId"
            :options="studentOptions"
            :loading="isFetchingStudents"
            :placeholder="t('guidanceJournal.filters.student')"
            clearable
            @update:model-value="(val) => { studentId = val === null ? null : Number(val); resetPage(); }"
          />

          <Select
            :model-value="signedFilter"
            @update:model-value="(v) => { signedFilter = v as SignedFilter; resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('guidanceJournal.filters.status')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('guidanceJournal.filters.allStatus') }}</SelectItem>
              <SelectItem value="signed">{{ t('guidanceJournal.status.signed') }}</SelectItem>
              <SelectItem value="unsigned">{{ t('guidanceJournal.status.unsigned') }}</SelectItem>
            </SelectContent>
          </Select>

          <div>
            <label class="text-xs font-medium text-slate-600" for="guidance-start-date">{{ t('guidanceJournal.filters.startDate') }}</label>
            <DateInput id="guidance-start-date" v-model="startDate" @update:model-value="resetPage" />
          </div>
          <div>
            <label class="text-xs font-medium text-slate-600" for="guidance-end-date">{{ t('guidanceJournal.filters.endDate') }}</label>
            <DateInput id="guidance-end-date" v-model="endDate" :min="startDate || undefined" @update:model-value="resetPage" />
          </div>

          <template #messages>
            <p v-if="dateRangeError" class="text-xs text-red-600">{{ dateRangeError }}</p>
          </template>
        </FilterContainer>
      </template>
    </BaseTable>

    <BulkSignDialog
      v-if="canApprove"
      v-model:open="showBulkDialog"
      :entry-ids="selectedIds"
      @signed="handleSigned"
    />

    <BulkResultDialog
      v-model:open="showResult"
      :title="t('guidanceJournal.bulkSign.resultTitle')"
      entity="guidanceEntry"
      :result="bulkResult"
    />
  </div>
</template>
