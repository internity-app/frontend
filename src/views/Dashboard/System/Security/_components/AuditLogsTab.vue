<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDateTime, formatDateTimeShort } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import BaseTable from '@/components/ui/BaseTable.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import SearchInput from '@/components/ui/SearchInput.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from '@/components/ui/dialog';
import { Eye, Activity } from '@lucide/vue';
import { useAuditLogsQuery, useAuditLogDetailQuery } from '@/hooks/System/AuditLogs/auditLog.queries';
import type { ColumnDef } from '@tanstack/vue-table';
import type { AuditLog, AuditLogFilters } from '@/types/System/AuditLogs/auditLog';

const { t, te } = useI18n();

const ACTION_BADGE_CLASS: Record<string, string> = {
  created: 'border-transparent bg-green-100 text-green-700',
  updated: 'border-transparent bg-teal-internity/10 text-navy-internity',
  deleted: 'border-transparent bg-red-100 text-red-700',
};

const actionLabel = (action: string) => {
  const key = `system.security.audit.actions.${action}`;
  return te(key) ? t(key) : action;
};
const search = defineModel<string>('search', { required: true });

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();

const queryFilters = computed<AuditLogFilters>(() => {
  const f: AuditLogFilters = { page: pageIndex.value, per_page: perPage.value };
  if (search.value) f.search = search.value;
  return f;
});

const { data, isLoading } = useAuditLogsQuery(queryFilters);

watch(search, resetPage);

const isModalOpen = ref(false);
const selectedLogId = ref<number | null>(null);

const { data: detailData, isLoading: isDetailLoading } = useAuditLogDetailQuery(selectedLogId);

const openDetail = (id: number) => {
  selectedLogId.value = id;
  isModalOpen.value = true;
};

const columns = computed<ColumnDef<AuditLog>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('system.common.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'table_name',
    header: t('system.security.audit.columns.table'),
    cell: ({ row }) => h('span', { class: 'font-semibold text-navy-internity' }, row.original.table_name)
  },
  {
    accessorKey: 'action',
    header: t('system.security.audit.columns.action'),
    cell: ({ row }) => h(
      Badge,
      { variant: 'neutralSoft', class: `font-semibold ${ACTION_BADGE_CLASS[row.original.action] ?? ''}` },
      () => actionLabel(row.original.action)
    )
  },
  {
    id: 'user',
    header: t('system.security.audit.columns.user'),
    cell: ({ row }) => h('span', { class: 'text-slate-700' }, row.original.user?.full_name ?? t('system.common.systemGuest'))
  },
  {
    accessorKey: 'ip_address',
    header: t('system.common.ipAddress'),
    cell: ({ row }) => h('span', { class: 'text-slate-700' }, row.original.ip_address)
  },
  {
    accessorKey: 'created_at',
    header: t('system.security.audit.columns.time'),
    cell: ({ row }) => h('span', { class: 'text-slate-700' }, formatDateTimeShort(row.original.created_at))
  },
  {
    id: 'actions',
    header: t('system.common.action'),
    cell: ({ row }) => h(Button, {
      variant: 'outline',
      size: 'icon-sm',
      title: t('system.common.detail'),
      'aria-label': t('system.common.detail'),
      onClick: () => openDetail(row.original.id)
    }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' }))
  }
]);
</script>

<template>
  <div>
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
        <FilterContainer embedded :has-active-filters="search.trim() !== ''" @reset="search = ''">
          <SearchInput v-model="search" :placeholder="t('system.security.audit.searchPlaceholder')" />
        </FilterContainer>
      </template>
    </BaseTable>

    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="sm:max-w-2xl overflow-x-hidden">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2">
            <Activity class="w-5 h-5 text-navy-internity" />
            {{ t('system.security.audit.detailTitle') }}
          </DialogTitle>
          <DialogDescription>
            {{ t('system.security.audit.detailDescription') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isDetailLoading" class="flex justify-center py-8">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
        </div>
        <div v-else-if="detailData?.data" class="space-y-6">
          <div class="grid grid-cols-1 gap-4 bg-slate-50 p-4 rounded-md border border-slate-100 sm:grid-cols-2">
            <div>
              <p class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.audit.columns.action') }}</p>
              <Badge variant="outline" class="uppercase">{{ detailData.data.action }}</Badge>
            </div>
            <div>
              <p class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.audit.tableRecord') }}</p>
              <p class="text-sm font-mono text-navy-internity font-semibold">{{ detailData.data.table_name }} (#{{ detailData.data.record_id }})</p>
            </div>
            <div>
              <p class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.audit.columns.user') }}</p>
              <p class="text-sm text-slate-800">{{ detailData.data.user ? detailData.data.user.full_name : t('system.common.systemGuest') }}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.audit.ipAndTime') }}</p>
              <p class="text-sm text-slate-800">{{ detailData.data.ip_address }} &bull; {{ formatDateTime(detailData.data.created_at) }}</p>
            </div>
            <div class="col-span-2">
              <p class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.common.userAgent') }}</p>
              <p class="text-xs text-slate-600 truncate bg-white p-2 rounded border" :title="detailData.data.user_agent">{{ detailData.data.user_agent }}</p>
            </div>
          </div>

          <div class="space-y-4">
            <div v-if="detailData.data.old_value">
              <p class="text-xs text-slate-500 uppercase font-semibold mb-2">{{ t('system.security.audit.oldValue') }}</p>
              <pre class="bg-slate-900 text-slate-50 p-4 rounded-md text-xs overflow-x-auto">{{ JSON.stringify(detailData.data.old_value, null, 2) }}</pre>
            </div>
            <div v-if="detailData.data.new_value">
              <p class="text-xs text-slate-500 uppercase font-semibold mb-2">{{ t('system.security.audit.newValue') }}</p>
              <pre class="bg-teal-950 text-teal-50 p-4 rounded-md text-xs overflow-x-auto">{{ JSON.stringify(detailData.data.new_value, null, 2) }}</pre>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>
