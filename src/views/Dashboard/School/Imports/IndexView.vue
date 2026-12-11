<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDateTime } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useImportBatchesQuery } from '@/hooks/School/Imports/importBatch.queries';
import { useCancelImportBatchMutation } from '@/hooks/School/Imports/importBatch.mutations';
import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { UploadCloud, Eye, CheckCircle2, Ban } from '@lucide/vue';
import { IMPORT_BATCH_STATUS_VARIANTS } from '@/types/School/Imports/importBatch';
import type { ImportBatch, ImportBatchFilters } from '@/types/School/Imports/importBatch';
import ErrorLogModal from './_components/ErrorLogModal.vue';

const { t } = useI18n();
const authStore = useAuthStore();
const canCancel = computed(() => authStore.hasPermission('students:create') || authStore.hasPermission('companies:create') || authStore.hasPermission('school-users:create'));
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filters = ref<ImportBatchFilters>({
  type: 'all', status: 'all'
});

const queryFilters = computed<ImportBatchFilters>(() => {
  const f: ImportBatchFilters = { page: pageIndex.value, per_page: perPage.value };
  if (filters.value.type && filters.value.type !== 'all') f.type = filters.value.type;
  if (filters.value.status && filters.value.status !== 'all') f.status = filters.value.status;
  return f;
});

const { data, isLoading } = useImportBatchesQuery(queryFilters);
const { mutate: cancelBatch, isPending: isCancelling } = useCancelImportBatchMutation();
const items = computed<ImportBatch[]>(() => data.value?.data?.data ?? []);

const handleCancelBatch = (id: number) => {
  confirmThen({
    title: t('schoolAcademic.imports.index.cancelConfirm.title'),
    message: t('schoolAcademic.imports.index.cancelConfirm.message'),
    variant: 'destructive',
  }, () => cancelBatch(id));
};

const hasActiveFilters = computed(() => {
  return (filters.value.type !== undefined && filters.value.type !== 'all') ||
         (filters.value.status !== undefined && filters.value.status !== 'all');
});

watch(() => [filters.value.type, filters.value.status], resetPage);

const handleResetFilters = () => {
  filters.value = { type: 'all', status: 'all' };
  resetPagination();
};

const isErrorModalOpen = ref(false);
const selectedBatchId = ref<number | null>(null);

const openErrorLog = (id: number) => {
  selectedBatchId.value = id;
  isErrorModalOpen.value = true;
};

const hasLog = (row: ImportBatch) => row.failed_count > 0 || row.skipped_count > 0;

const canCancelRow = (row: ImportBatch) => canCancel.value && (row.status === 'pending' || row.status === 'processing');
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolAcademic.imports.index.title')"
      :subtitle="t('schoolAcademic.imports.index.subtitle')"
      :icon="UploadCloud"
    />

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Select v-model="filters.type">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolAcademic.imports.index.filters.allTypes')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolAcademic.imports.index.filters.allTypes') }}</SelectItem>
              <SelectItem value="students">{{ t('schoolAcademic.imports.index.types.students') }}</SelectItem>
              <SelectItem value="school_users">{{ t('schoolAcademic.imports.index.types.schoolUsers') }}</SelectItem>
              <SelectItem value="companies">{{ t('schoolAcademic.imports.index.types.companies') }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="filters.status">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolAcademic.imports.index.filters.allStatuses')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolAcademic.imports.index.filters.allStatuses') }}</SelectItem>
              <SelectItem value="pending">{{ t('schoolAcademic.imports.index.statuses.pending') }}</SelectItem>
              <SelectItem value="processing">{{ t('schoolAcademic.imports.index.statuses.processing') }}</SelectItem>
              <SelectItem value="completed">{{ t('schoolAcademic.imports.index.statuses.completed') }}</SelectItem>
              <SelectItem value="failed">{{ t('schoolAcademic.imports.index.statuses.failed') }}</SelectItem>
              <SelectItem value="cancelled">{{ t('schoolAcademic.imports.index.statuses.cancelled') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolAcademic.imports.index.columns.no') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.imports.index.columns.type') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.imports.index.columns.status') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.imports.index.columns.rowStats') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.imports.index.columns.uploadedAt') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.imports.index.columns.errorLog') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-bold capitalize text-navy-internity">{{ row.type }}</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="IMPORT_BATCH_STATUS_VARIANTS[row.status] ?? 'warning'" class="uppercase tracking-wider">
                    {{ row.status }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col gap-1 text-xs">
                    <span class="text-slate-600">{{ t('schoolAcademic.imports.index.rowTotal', { count: row.total_rows }) }}</span>
                    <span class="font-medium text-emerald-600">{{ t('schoolAcademic.imports.index.rowSuccess', { count: row.success_count }) }}</span>
                    <span v-if="row.failed_count > 0" class="font-bold text-red-600">
                      {{ t('schoolAcademic.imports.index.rowFailed', { count: row.failed_count }) }}
                    </span>
                    <span v-if="row.skipped_count > 0" class="font-medium text-amber-600">
                      {{ t('schoolAcademic.imports.index.rowSkipped', { count: row.skipped_count }) }}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ formatDateTime(row.created_at) }}</span>
                </TableCell>
                <TableCell>
                  <div v-if="canCancelRow(row) || hasLog(row)" class="flex gap-2">
                    <Button
                      v-if="canCancelRow(row)"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolAcademic.imports.index.cancel')"
                      :disabled="isCancelling"
                      @click="handleCancelBatch(row.id)"
                    >
                      <Ban class="w-4 h-4" />
                    </Button>
                    <Button
                      v-if="hasLog(row)"
                      variant="outline"
                      size="icon"
                      :title="t('schoolAcademic.imports.index.viewLog')"
                      @click="openErrorLog(row.id)"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                  </div>
                  <div v-else-if="row.status === 'completed'" class="flex items-center text-xs font-bold text-emerald-600">
                    <CheckCircle2 class="mr-1 w-4 h-4" /> {{ t('schoolAcademic.imports.index.perfect') }}
                  </div>
                  <span v-else class="text-xs italic text-slate-400">-</span>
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

    <ErrorLogModal v-model:open="isErrorModalOpen" :batch-id="selectedBatchId" />
  </div>
</template>
