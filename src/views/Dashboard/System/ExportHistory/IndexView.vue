<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDateTime } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Download, FileDown, RefreshCw } from '@lucide/vue';
import { useExportHistoryQuery } from '@/hooks/System/BackgroundJobs/job.queries';
import { useDownloadExportMutation } from '@/hooks/System/BackgroundJobs/job.mutations';
import { EXPORT_STATUSES, EXPORT_STATUS_VARIANTS, EXPORT_TYPES } from '@/types/System/BackgroundJobs/job';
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
const items = computed<ExportBatch[]>(() => data.value?.data?.data ?? []);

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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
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
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead>{{ t('system.exportHistory.columns.type') }}</TableHead>
              <TableHead>{{ t('system.exportHistory.columns.status') }}</TableHead>
              <TableHead>{{ t('system.exportHistory.columns.createdAt') }}</TableHead>
              <TableHead>{{ t('system.exportHistory.columns.expiresAt') }}</TableHead>
              <TableHead>{{ t('system.exportHistory.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="row in items" :key="row.id">
                <TableCell>
                  <span class="font-semibold text-navy-internity">{{ typeLabel(row.type) }}</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="EXPORT_STATUS_VARIANTS[row.status] ?? 'outline'">
                    {{ statusLabel(row.status) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ formatDateTime(row.created_at) }}</span>
                </TableCell>
                <TableCell>
                  <span :class="isExpired(row) ? 'text-sm text-red-600' : 'text-sm text-slate-600'">
                    {{ formatDateTime(row.expires_at) || '-' }}
                  </span>
                </TableCell>
                <TableCell>
                  <Button
                    variant="outline"
                    size="icon"
                    :title="t('system.exportHistory.download')"
                    :aria-label="t('system.exportHistory.download')"
                    :disabled="!canDownload(row) || isDownloading"
                    @click="downloadExport(row.id)"
                  >
                    <Download class="w-4 h-4 text-teal-600" />
                  </Button>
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
  </div>
</template>
