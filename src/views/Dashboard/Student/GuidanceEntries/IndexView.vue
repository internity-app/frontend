<script setup lang="ts">
import InfoNote from '@/components/shared/InfoNote.vue';
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { toast } from '@/lib/toast';
import { formatDateLong } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useGuidanceEntryLock, useStudentGuidanceEntriesQuery } from '@/hooks/Student/GuidanceEntries/guidanceEntry.queries';
import {
  useDeleteStudentGuidanceEntryMutation,
  useExportStudentGuidancePdfMutation,
} from '@/hooks/Student/GuidanceEntries/guidanceEntry.mutations';
import { useOwnActivePlacementsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import type { ActivePlacementOption } from '@/hooks/Student/Placements/ownPlacement.queries';
import ReportTitleDialog from './_components/ReportTitleDialog.vue';
import { BookOpen, BookOpenCheck, Download, Edit, Eye, Loader2, Pencil, Plus, Trash2 } from '@lucide/vue';
import type { GuidanceEntry, GuidanceEntryFilters } from '@/types/Student/GuidanceEntries/guidanceEntry';

type SignedFilter = 'all' | 'signed' | 'unsigned';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('guidance-journals:create'));
const canUpdate = computed(() => authStore.hasPermission('guidance-journals:update'));
const canDelete = computed(() => authStore.hasPermission('guidance-journals:delete'));
const canEditTitle = computed(() => canCreate.value || canUpdate.value || authStore.hasPermission('guidance-journals:approve'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const startDate = ref('');
const endDate = ref('');
const signedFilter = ref<SignedFilter>('all');
const placementId = ref<number | undefined>(undefined);

const isDateRangeValid = computed(() => !startDate.value || !endDate.value || endDate.value >= startDate.value);
watch(isDateRangeValid, (valid) => {
  if (!valid) toast.error(t('guidanceJournal.filters.dateRangeError'));
});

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
  : { options: computed<ActivePlacementOption[]>(() => []) };
const showPlacementFilter = computed(() => placementOptions.value.length > 1);

const entries = computed<GuidanceEntry[]>(() => data.value?.data?.data ?? []);
const topLevelJournal = computed(() => data.value?.data?.journal ?? null);
const isJournalSigned = computed(() => topLevelJournal.value?.is_signed ?? false);
const canMutateJournal = computed(() => Boolean(topLevelJournal.value?.can_edit));
const isEntryLocked = useGuidanceEntryLock();
const currentTitle = computed(() => (topLevelJournal.value ? topLevelJournal.value.report_title : null));
const signedCount = computed(() => entries.value.filter((entry) => entry.is_signed).length);
const subtitle = computed(() => t('guidanceJournal.student.index.subtitle'));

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

const withPlacement = (action: () => void) => {
  if (showPlacementFilter.value && !placementId.value) {
    toast.error(t('guidanceJournal.form.validation.placementRequired'));
    return;
  }
  action();
};

const handleDelete = (entry: GuidanceEntry) => {
  confirmThen({
    title: t('guidanceJournal.student.index.deleteTitle'),
    message: t('guidanceJournal.student.index.deleteMessage', { date: formatDateLong(entry.entry_date) }),
    variant: 'destructive',
  }, () => deleteEntry(entry.id));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('guidanceJournal.student.index.title')"
      :subtitle="subtitle"
      :icon="BookOpenCheck"
    >
      <template #action>
        <Button v-if="canCreate && canMutateJournal" variant="navy" @click="router.push({ name: 'student.guidance-entries.create' })">
          <Plus class="w-4 h-4" /> {{ t('guidanceJournal.student.index.create') }}
        </Button>
        <Button variant="gradientTeal" :disabled="isExporting" @click="withPlacement(() => exportPdf(placementId))">
          <Loader2 v-if="isExporting" class="w-4 h-4 animate-spin" />
          <Download v-else class="w-4 h-4" />
          {{ t('guidanceJournal.student.index.downloadPdf') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="flex size-7 items-center justify-center rounded-lg bg-teal-internity/10 text-teal-internity">
            <BookOpen class="size-4" />
          </span>
          <span class="text-xs font-semibold text-slate-600">{{ t('guidanceJournal.reportTitle.label') }}</span>
        </div>
        <Badge v-if="isJournalSigned" variant="success">
          {{ t('guidanceJournal.journal.approved') }}
        </Badge>
        <Badge v-else-if="entries.length" :variant="signedCount === entries.length ? 'success' : 'teal'">
          {{ signedCount }}/{{ entries.length }} {{ t('guidanceJournal.status.signed') }}
        </Badge>
      </div>

      <button
        v-if="canEditTitle && canMutateJournal"
        type="button"
        class="group mt-3 flex w-full items-start justify-between gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-internity"
        @click="withPlacement(() => { showTitleDialog = true; })"
      >
        <span :class="currentTitle ? 'text-sm font-semibold text-navy-internity md:text-base' : 'text-sm italic text-slate-400 md:text-base'">
          {{ currentTitle || t('guidanceJournal.journal.titleNotSet') }}
        </span>
        <Pencil class="mt-0.5 size-4 shrink-0 text-teal-internity transition-transform group-hover:scale-105" />
      </button>
      <p
        v-else
        :class="['mt-3 px-2 py-1.5 text-sm md:text-base', currentTitle ? 'font-semibold text-navy-internity' : 'italic text-slate-400']"
      >
        {{ currentTitle || t('guidanceJournal.journal.titleNotSet') }}
      </p>
    </div>

    <InfoNote>{{ isJournalSigned ? t('guidanceJournal.student.index.lockedNotice') : t('guidanceJournal.journal.pdfNote') }}</InfoNote>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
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

          <div class="filter-date-pair">
            <DateInput
              id="guidance-start-date"
              v-model="startDate"
              :prefix="t('guidanceJournal.filters.startDate')"
              @update:model-value="resetPage"
            />
            <DateInput
              id="guidance-end-date"
              v-model="endDate"
              :min="startDate || undefined"
              :prefix="t('guidanceJournal.filters.endDate')"
              @update:model-value="resetPage"
            />
          </div>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('guidanceJournal.columns.number') }}</TableHead>
              <TableHead>{{ t('guidanceJournal.columns.date') }}</TableHead>
              <TableHead>{{ t('guidanceJournal.columns.studentNote') }}</TableHead>
              <TableHead>{{ t('guidanceJournal.columns.supervisorAdvice') }}</TableHead>
              <TableHead>{{ t('guidanceJournal.columns.status') }}</TableHead>
              <TableHead>{{ t('guidanceJournal.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="entries.length">
              <TableRow v-for="(row, idx) in entries" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="whitespace-nowrap text-sm text-slate-700">{{ formatDateLong(row.entry_date) }}</span>
                </TableCell>
                <TableCell>
                  <p class="line-clamp-2 max-w-xs text-sm text-slate-600">{{ row.student_note || '-' }}</p>
                </TableCell>
                <TableCell>
                  <p class="line-clamp-2 max-w-xs text-sm text-slate-600">{{ row.supervisor_advice || '-' }}</p>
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
                      @click="router.push({ name: 'student.guidance-entries.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canUpdate && !isEntryLocked(row)"
                      variant="outline"
                      size="icon"
                      :title="t('guidanceJournal.actions.edit')"
                      @click="router.push({ name: 'student.guidance-entries.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete && !isEntryLocked(row)"
                      variant="destructive"
                      size="icon"
                      :title="t('guidanceJournal.actions.delete')"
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

    <ReportTitleDialog v-if="canEditTitle && canMutateJournal" v-model:open="showTitleDialog" :current-title="currentTitle" :placement-id="placementId" />
  </div>
</template>
