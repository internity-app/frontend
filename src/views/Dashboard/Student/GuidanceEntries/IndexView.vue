<script setup lang="ts">
import InfoNote from '@/components/ui/InfoNote.vue';
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { formatDateLong } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStudentGuidanceEntriesQuery } from '@/hooks/Student/GuidanceEntries/guidanceEntry.queries';
import {
  useDeleteStudentGuidanceEntryMutation,
  useExportStudentGuidancePdfMutation,
} from '@/hooks/Student/GuidanceEntries/guidanceEntry.mutations';
import { useOwnActivePlacementsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import ReportTitleDialog from './_components/ReportTitleDialog.vue';
import { BookOpenCheck, Download, Edit, Eye, Loader2, Plus, Trash2, Type } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import type { GuidanceEntry, GuidanceEntryFilters } from '@/types/Student/GuidanceEntries/guidanceEntry';

type SignedFilter = 'all' | 'signed' | 'unsigned';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('guidance-journals:create'));
const canUpdate = computed(() => authStore.hasPermission('guidance-journals:update'));
const canDelete = computed(() => authStore.hasPermission('guidance-journals:delete'));
const canEditTitle = computed(() => canCreate.value || canUpdate.value);

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const startDate = ref('');
const endDate = ref('');
const signedFilter = ref<SignedFilter>('all');
const placementId = ref<number | undefined>(undefined);

const isDateRangeValid = computed(() => !startDate.value || !endDate.value || endDate.value >= startDate.value);
const dateRangeError = computed(() => (isDateRangeValid.value ? '' : t('guidanceJournal.filters.dateRangeError')));

const queryFilters = computed<GuidanceEntryFilters>(() => {
  const f: GuidanceEntryFilters = { page: pageIndex.value, per_page: perPage.value };
  if (placementId.value) f.internship_placement_id = placementId.value;
  if (signedFilter.value !== 'all') f.is_signed = signedFilter.value === 'signed';
  if (isDateRangeValid.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

const { data, isLoading } = useStudentGuidanceEntriesQuery(queryFilters);
const { mutate: deleteEntry, isPending: isDeleting } = useDeleteStudentGuidanceEntryMutation();
const { mutate: exportPdf, isPending: isExporting } = useExportStudentGuidancePdfMutation();

const { options: placementOptions } = authStore.hasPermission('placements:read')
  ? useOwnActivePlacementsQuery(['Active', 'Completed'])
  : { options: computed(() => []) };
const showPlacementFilter = computed(() => placementOptions.value.length > 1);

const entries = computed(() => data.value?.data?.data ?? []);
const isJournalSigned = computed(() => entries.value.some((entry) => !!entry.journal?.is_signed));
const isEntryLocked = (entry: GuidanceEntry) => entry.is_signed || !!entry.journal?.is_signed;
const currentTitle = computed(() => entries.value.find((entry) => entry.report_title)?.report_title ?? null);
const subtitle = computed(() => (currentTitle.value
  ? t('guidanceJournal.student.index.subtitleWithTitle', { title: currentTitle.value })
  : t('guidanceJournal.student.index.subtitle')));

const hasActiveFilters = computed(() =>
  startDate.value !== '' || endDate.value !== '' || signedFilter.value !== 'all' || placementId.value !== undefined
);

const handleResetFilters = () => {
  startDate.value = '';
  endDate.value = '';
  signedFilter.value = 'all';
  placementId.value = undefined;
  resetPage();
};

const showTitleDialog = ref(false);

const handleDelete = (entry: GuidanceEntry) => {
  confirmThen({
    title: t('guidanceJournal.student.index.deleteTitle'),
    message: t('guidanceJournal.student.index.deleteMessage', { date: formatDateLong(entry.entry_date) }),
    variant: 'destructive',
  }, () => deleteEntry(entry.id));
};

const columns = computed<ColumnDef<GuidanceEntry>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('guidanceJournal.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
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
    id: 'supervisor_advice',
    header: t('guidanceJournal.columns.supervisorAdvice'),
    cell: ({ row }) => h('p', { class: 'max-w-xs text-sm text-slate-600 line-clamp-2' }, row.original.supervisor_advice || '-'),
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
        onClick: () => router.push({ name: 'student.guidance-entries.detail', params: { id: row.original.id } }),
      }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' })),
      canUpdate.value && !isEntryLocked(row.original) && h(Button, {
        variant: 'outline', size: 'icon', title: t('guidanceJournal.actions.edit'),
        onClick: () => router.push({ name: 'student.guidance-entries.edit', params: { id: row.original.id } }),
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
      canDelete.value && !isEntryLocked(row.original) && h(Button, {
        variant: 'destructive', size: 'icon', title: t('guidanceJournal.actions.delete'), disabled: isDeleting.value,
        onClick: () => handleDelete(row.original),
      }, () => h(Trash2, { class: 'w-4 h-4' })),
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('guidanceJournal.student.index.title')"
      :subtitle="subtitle"
      :icon="BookOpenCheck"
    >
      <template #action>
        <Button v-if="canCreate && !isJournalSigned" variant="navy" @click="router.push({ name: 'student.guidance-entries.create' })">
          <Plus class="w-4 h-4" /> {{ t('guidanceJournal.student.index.create') }}
        </Button>
        <Button v-if="canEditTitle && !isJournalSigned" variant="outline" @click="showTitleDialog = true">
          <Type class="w-4 h-4" /> {{ t('guidanceJournal.student.index.editTitle') }}
        </Button>
        <Button variant="gradientTeal" :disabled="isExporting" @click="exportPdf(placementId)">
          <Loader2 v-if="isExporting" class="w-4 h-4 animate-spin" />
          <Download v-else class="w-4 h-4" />
          {{ t('guidanceJournal.student.index.downloadPdf') }}
        </Button>
      </template>
    </PageHeader>

    <InfoNote>{{ isJournalSigned ? t('guidanceJournal.student.index.lockedNotice') : t('guidanceJournal.journal.pdfNote') }}</InfoNote>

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
          <Select
            v-if="showPlacementFilter"
            :model-value="placementId ? String(placementId) : 'all'"
            @update:model-value="(v) => { placementId = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('guidanceJournal.filters.placement')" /></SelectTrigger>
            <SelectContent class="w-(--reka-select-trigger-width)">
              <SelectItem value="all">{{ t('guidanceJournal.filters.allPlacements') }}</SelectItem>
              <SelectItem v-for="option in placementOptions" :key="option.placementId" :value="String(option.placementId)">{{ option.label }}</SelectItem>
            </SelectContent>
          </Select>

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

    <ReportTitleDialog v-if="canEditTitle && !isJournalSigned" v-model:open="showTitleDialog" :current-title="currentTitle" :placement-id="placementId" />
  </div>
</template>
