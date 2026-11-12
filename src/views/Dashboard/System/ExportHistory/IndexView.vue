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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download, FileDown, RefreshCw } from '@lucide/vue';
import { useExportHistoryQuery } from '@/hooks/System/BackgroundJobs/job.queries';
import { useDownloadExportMutation } from '@/hooks/System/BackgroundJobs/job.mutations';
import { EXPORT_STATUSES, EXPORT_STATUS_VARIANTS, EXPORT_TYPES } from '@/types/System/BackgroundJobs/job';
import type { ColumnDef } from '@tanstack/vue-table';
import type { ExportBatch, ExportBatchFilters, ExportStatus, ExportType } from '@/types/System/BackgroundJobs/job';

const { t, te } = useI18n();
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filterType = ref<ExportType | 'all'>('all');
const filterStatus = ref<ExportStatus | 'all'>('all');

const queryFilters = computed<ExportBatchFilters>(() => {
  const f: ExportBatchFilters = { page: pageIndex.value, per_page: perPage.value };
  if (filterType.value !== 'all') f.type = filterType.value;
  if (filterStatus.value !== 'all') f.status = filterStatus.value;
  return f;
});

const { data, isLoading, isFetching, refetch } = useExportHistoryQuery(queryFilters);
const { mutate: downloadExport, isPending: isDownloading } = useDownloadExportMutation();

watch([filterType, filterStatus], resetPage);

const hasActiveFilters = computed(() => filterType.value !== 'all' || filterStatus.value !== 'all');

const handleResetFilters = () => {
  filterType.value = 'all';
  filterStatus.value = 'all';
  resetPagination();
};

const typeLabel = (type: ExportType) => {
  const key = `system.exportHistory.types.${type}`;
  return te(key) ? t(key) : type;
};

const statusLabel = (status: ExportStatus) => {
  const key = `system.exportHistory.status.${status}`;
  return te(key) ? t(key) : status;
};

const isExpired = (batch: ExportBatch) => !!batch.expires_at && new Date(batch.expires_at).getTime() < Date.now();

const canDownload = (batch: ExportBatch) => batch.status === 'completed' && !isExpired(batch);

const columns = computed<ColumnDef<ExportBatch>[]>(() => [
  {
    id: 'type',
    header: t('system.exportHistory.columns.type'),
    cell: ({ row }) => h('span', { class: 'font-semibold text-navy-internity' }, typeLabel(row.original.type)),
  },
  {
    id: 'status',
    header: t('system.exportHistory.columns.status'),
    cell: ({ row }) => h(Badge, { variant: EXPORT_STATUS_VARIANTS[row.original.status] ?? 'outline' }, () => statusLabel(row.original.status)),
  },
  {
    id: 'created_at',
    header: t('system.exportHistory.columns.createdAt'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, formatDateTime(row.original.created_at)),
  },
  {
    id: 'expires_at',
    header: t('system.exportHistory.columns.expiresAt'),
    cell: ({ row }) => h('span', { class: isExpired(row.original) ? 'text-sm text-red-600' : 'text-sm text-slate-600' }, formatDateTime(row.original.expires_at) || '-'),
  },
  {
    id: 'actions',
    header: t('system.exportHistory.columns.actions'),
    cell: ({ row }) => h(Button, {
      variant: 'outline',
      size: 'icon',
      title: t('system.exportHistory.download'),
      'aria-label': t('system.exportHistory.download'),
      disabled: !canDownload(row.original) || isDownloading.value,
      onClick: () => downloadExport(row.original.id),
    }, () => h(Download, { class: 'w-4 h-4 text-teal-600' })),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('system.exportHistory.title')"
      :subtitle="t('system.exportHistory.subtitle')"
      :icon="FileDown"
    >
      <template #action>
        <Button variant="outline" :disabled="isFetching" @click="refetch()">
          <RefreshCw class="w-4 h-4" :class="isFetching ? 'animate-spin' : ''" />
          {{ t('system.exportHistory.refresh') }}
        </Button>
      </template>
    </PageHeader>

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
          <Select v-model="filterType">
            <SelectTrigger>
              <SelectValue :placeholder="t('system.exportHistory.allTypes')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('system.exportHistory.allTypes') }}</SelectItem>
              <SelectItem v-for="type in EXPORT_TYPES" :key="type" :value="type">{{ typeLabel(type) }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="filterStatus">
            <SelectTrigger>
              <SelectValue :placeholder="t('system.exportHistory.allStatuses')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('system.exportHistory.allStatuses') }}</SelectItem>
              <SelectItem v-for="status in EXPORT_STATUSES" :key="status" :value="status">{{ statusLabel(status) }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </template>
    </BaseTable>
  </div>
</template>
