<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDateTime } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { useImportBatchesQuery } from '@/hooks/School/Imports/importBatch.queries';
import { useCancelImportBatchMutation } from '@/hooks/School/Imports/importBatch.mutations';
import { useAuthStore } from '@/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { UploadCloud, Eye, CheckCircle2, Ban } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import { IMPORT_BATCH_STATUS_VARIANTS } from '@/types/School/Imports/importBatch';
import type { ImportBatch, ImportBatchFilters } from '@/types/School/Imports/importBatch';
import ErrorLogModal from './_components/ErrorLogModal.vue';

const { t } = useI18n();
const authStore = useAuthStore();
const canCancel = computed(() => authStore.hasPermission('students:read') || authStore.hasPermission('companies:read'));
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

const columns = computed<ColumnDef<ImportBatch>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolAcademic.imports.index.columns.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'type',
    header: t('schoolAcademic.imports.index.columns.type'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity capitalize' }, row.original.type)
  },
  {
    accessorKey: 'status',
    header: t('schoolAcademic.imports.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: IMPORT_BATCH_STATUS_VARIANTS[row.original.status] ?? 'warning', class: 'uppercase tracking-wider' }, () => row.original.status)
  },
  {
    id: 'progress',
    header: t('schoolAcademic.imports.index.columns.rowStats'),
    cell: ({ row }) => {
      const r = row.original;
      return h('div', { class: 'flex flex-col gap-1 text-xs' }, [
        h('span', { class: 'text-slate-600' }, t('schoolAcademic.imports.index.rowTotal', { count: r.total_rows })),
        h('span', { class: 'text-emerald-600 font-medium' }, t('schoolAcademic.imports.index.rowSuccess', { count: r.success_count })),
        r.failed_count > 0 ? h('span', { class: 'text-red-600 font-bold' }, t('schoolAcademic.imports.index.rowFailed', { count: r.failed_count })) : null,
      ]);
    }
  },
  {
    accessorKey: 'created_at',
    header: t('schoolAcademic.imports.index.columns.uploadedAt'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, formatDateTime(row.original.created_at))
  },
  {
    id: 'actions',
    header: t('schoolAcademic.imports.index.columns.errorLog'),
    cell: ({ row }) => {
      const canCancelRow = canCancel.value && (row.original.status === 'pending' || row.original.status === 'processing');
      if (canCancelRow || row.original.failed_count > 0) {
        return h('div', { class: 'flex gap-2' }, [
          canCancelRow && h(Button, {
            variant: 'destructive',
            size: 'icon',
            title: t('schoolAcademic.imports.index.cancel'),
            disabled: isCancelling.value,
            onClick: () => handleCancelBatch(row.original.id)
          }, () => h(Ban, { class: 'w-4 h-4' })),
          row.original.failed_count > 0 && h(Button, {
            variant: 'outline',
            size: 'icon',
            title: t('schoolAcademic.imports.index.viewLog'),
            onClick: () => openErrorLog(row.original.id)
          }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' }))
        ]);
      }
      if (row.original.status === 'completed') {
        return h('div', { class: 'flex items-center text-emerald-600 text-xs font-bold' }, [
          h(CheckCircle2, { class: 'w-4 h-4 mr-1' }), t('schoolAcademic.imports.index.perfect')
        ]);
      }
      return h('span', { class: 'text-slate-400 text-xs italic' }, '-');
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolAcademic.imports.index.title')"
      :subtitle="t('schoolAcademic.imports.index.subtitle')"
      :icon="UploadCloud"
    />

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
      </template>
    </BaseTable>

    <ErrorLogModal v-model:open="isErrorModalOpen" :batch-id="selectedBatchId" />
  </div>
</template>
