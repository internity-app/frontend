<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDateTime } from '@/lib/date';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from '@/components/ui/dialog';
import { Eye, Activity } from 'lucide-vue-next';
import { useAuditLogsQuery, useAuditLogDetailQuery } from '@/hooks/System/AuditLogs/auditLog.queries';
import type { ColumnDef } from '@tanstack/vue-table';
import type { AuditLog, AuditLogFilters } from '@/types/System/AuditLogs/auditLog';

const { t } = useI18n();
const pageIndex = ref(1);
const filters = ref<AuditLogFilters>({
  page: 1, per_page: 10, search: ''
});

const queryFilters = computed<AuditLogFilters>(() => {
  const f: AuditLogFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (filters.value.search) f.search = filters.value.search;
  return f;
});

const { data, isLoading } = useAuditLogsQuery(queryFilters);

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '');
});

watch(() => filters.value.search, () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '' };
  pageIndex.value = 1;
};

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
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'user',
    header: t('system.security.audit.columns.user'),
    cell: ({ row }) => {
      const u = row.original.user;
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'font-medium text-slate-800' }, u ? u.full_name : t('system.common.systemGuest')),
        u ? h('span', { class: 'text-xs text-slate-500' }, u.email) : null
      ]);
    }
  },
  {
    accessorKey: 'action',
    header: t('system.security.audit.columns.action'),
    cell: ({ row }) => {
      let variant: 'default' | 'destructive' | 'outline' | 'secondary' | 'success' | 'warning' | 'teal' = 'outline';
      if (row.original.action === 'created') variant = 'success';
      if (row.original.action === 'updated') variant = 'warning';
      if (row.original.action === 'deleted') variant = 'destructive';
      return h(Badge, { variant }, () => row.original.action.toUpperCase());
    }
  },
  {
    accessorKey: 'table_name',
    header: t('system.security.audit.columns.table'),
    cell: ({ row }) => h(Badge, { variant: 'secondary', class: 'font-mono' }, () => row.original.table_name)
  },
  {
    accessorKey: 'ip_address',
    header: t('system.common.ipAddress'),
  },
  {
    accessorKey: 'created_at',
    header: t('system.security.audit.columns.time'),
    cell: ({ row }) => h('span', formatDateTime(row.original.created_at))
  },
  {
    id: 'actions',
    header: t('system.common.action'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('system.common.detail'),
          onClick: () => openDetail(row.original.id)
        }, () => h(Eye, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};

const handlePerPageChange = (newPerPage: number) => {
  filters.value.per_page = newPerPage;
  filters.value.page = 1;
  pageIndex.value = 1;
};
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <h3 class="text-base font-bold text-navy-internity">{{ t('system.security.audit.title') }}</h3>
    </div>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input 
            v-model="filters.search" 
            :placeholder="t('system.security.audit.searchPlaceholder')"
            class="w-full"
          />
        </div>
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="data?.data?.data || []"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="filters.per_page || 10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />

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
