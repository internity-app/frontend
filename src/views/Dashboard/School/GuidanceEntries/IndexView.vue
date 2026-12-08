<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { toast } from '@/lib/toast';
import { formatDateLong } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import { BULK_MAX_ITEMS, useBulkSelection } from '@/composables/Common/useBulkSelection';
import PageHeader from '@/components/shared/PageHeader.vue';
import BulkResultDialog from '@/components/shared/BulkResultDialog.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSchoolGuidanceEntriesQuery } from '@/hooks/School/GuidanceEntries/guidanceEntry.queries';
import { useStudentsQuery } from '@/hooks/School/Students/student.queries';
import BulkSignDialog from './_components/BulkSignDialog.vue';
import SignEntryDialog from './_components/SignEntryDialog.vue';
import { BookOpenCheck, Eye, PenLine } from '@lucide/vue';
import type { BulkResult } from '@/types/api';
import type { SchoolGuidanceEntryFilters } from '@/types/School/GuidanceEntries/guidanceEntry';
import type { GuidanceEntry } from '@/types/Student/GuidanceEntries/guidanceEntry';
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
watch(isDateRangeValid, (valid) => {
  if (!valid) toast.error(t('guidanceJournal.filters.dateRangeError'));
});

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
  }))
);

const entries = computed(() => data.value?.data?.data ?? []);

const selection = useBulkSelection();
const { selectedIds } = selection;
const isSignable = (entry: GuidanceEntry) => entry.can_sign ?? (!entry.is_signed && !entry.journal?.is_signed);
const selectableIds = computed(() => entries.value.filter(isSignable).map((entry) => entry.id));
const allSelected = computed(() => selectableIds.value.length > 0 && selectableIds.value.every(selection.isSelected));
const someSelected = computed(() => !allSelected.value && selectableIds.value.some(selection.isSelected));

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
const showSignDialog = ref(false);
const signEntryId = ref<number | null>(null);

const openSignDialog = (id: number) => {
  signEntryId.value = id;
  showSignDialog.value = true;
};

const checkboxClass = 'h-4 w-4 rounded border-slate-300 accent-navy-internity cursor-pointer';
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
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
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead v-if="canApprove" class="w-10 text-center">
                <input
                  type="checkbox"
                  :class="checkboxClass"
                  :checked="allSelected"
                  :indeterminate="someSelected"
                  :disabled="selectableIds.length === 0"
                  :aria-label="t('guidanceJournal.school.index.selectAll')"
                  @change="selection.toggleAll(selectableIds)"
                />
              </TableHead>
              <TableHead class="text-center">{{ t('guidanceJournal.columns.number') }}</TableHead>
              <TableHead>{{ t('guidanceJournal.columns.student') }}</TableHead>
              <TableHead>{{ t('guidanceJournal.columns.company') }}</TableHead>
              <TableHead>{{ t('guidanceJournal.columns.date') }}</TableHead>
              <TableHead>{{ t('guidanceJournal.columns.studentNote') }}</TableHead>
              <TableHead>{{ t('guidanceJournal.columns.status') }}</TableHead>
              <TableHead>{{ t('guidanceJournal.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="entries.length">
              <TableRow v-for="(row, idx) in entries" :key="row.id">
                <TableCell v-if="canApprove" class="text-center">
                  <input
                    type="checkbox"
                    :class="checkboxClass"
                    :checked="selection.isSelected(row.id)"
                    :disabled="!isSignable(row) || !selection.canSelect(row.id)"
                    :aria-label="t('guidanceJournal.school.index.selectRow')"
                    @change="selection.toggle(row.id)"
                  />
                </TableCell>
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col gap-0.5">
                    <span class="font-bold text-navy-internity">{{ row.student?.full_name || '-' }}</span>
                    <span v-if="row.student?.student_number" class="flex gap-1.5 text-xs">
                      <span class="text-slate-400">{{ t('ui.studentIdentity.nis') }}</span>
                      <span class="text-slate-600">{{ row.student.student_number }}</span>
                    </span>
                    <span v-if="row.student?.class_name" class="flex gap-1.5 text-xs">
                      <span class="text-slate-400">{{ t('ui.studentIdentity.class') }}</span>
                      <span class="text-slate-600">{{ row.student.class_name }}</span>
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700">{{ row.company_name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700 whitespace-nowrap">{{ formatDateLong(row.entry_date) }}</span>
                </TableCell>
                <TableCell>
                  <p class="max-w-xs text-sm text-slate-600 line-clamp-2">{{ row.student_note || '-' }}</p>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_signed ? 'success' : 'warning'" class="px-2.5 py-1">
                    {{ row.is_signed ? t('guidanceJournal.status.signed') : t('guidanceJournal.status.unsigned') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('guidanceJournal.actions.view')"
                      @click="router.push({ name: 'school.guidance-entries.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canApprove && isSignable(row)"
                      variant="outline"
                      size="icon"
                      :title="t('guidanceJournal.sign.submit')"
                      :aria-label="t('guidanceJournal.sign.submit')"
                      @click="openSignDialog(row.id)"
                    >
                      <PenLine class="w-4 h-4 text-teal-internity" />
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

    <BulkSignDialog
      v-if="canApprove"
      v-model:open="showBulkDialog"
      :entry-ids="selectedIds"
      @signed="handleSigned"
    />

    <SignEntryDialog
      v-if="canApprove"
      v-model:open="showSignDialog"
      :entry-id="signEntryId"
    />

    <BulkResultDialog
      v-model:open="showResult"
      :title="t('guidanceJournal.bulkSign.resultTitle')"
      :result="bulkResult"
    />
  </div>
</template>
