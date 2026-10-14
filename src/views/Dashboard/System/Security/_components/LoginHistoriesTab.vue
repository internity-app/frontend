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
import { Eye, Key } from 'lucide-vue-next';
import { useLoginHistoriesQuery, useLoginHistoryDetailQuery } from '@/hooks/System/LoginHistories/loginHistory.queries';
import type { ColumnDef } from '@tanstack/vue-table';
import type { LoginHistory, LoginHistoryFilters } from '@/types/System/LoginHistories/loginHistory';

const { t } = useI18n();
const pageIndex = ref(1);
const filters = ref<LoginHistoryFilters>({
  page: 1, per_page: 10, search: ''
});

const queryFilters = computed<LoginHistoryFilters>(() => {
  const f: LoginHistoryFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (filters.value.search) f.search = filters.value.search;
  return f;
});

const { data, isLoading } = useLoginHistoriesQuery(queryFilters);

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
const selectedHistoryId = ref<number | null>(null);

const { data: detailData, isLoading: isDetailLoading } = useLoginHistoryDetailQuery(selectedHistoryId);

const openDetail = (id: number) => {
  selectedHistoryId.value = id;
  isModalOpen.value = true;
};

const columns = computed<ColumnDef<LoginHistory>[]>(() => [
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
    header: t('system.security.login.columns.user'),
    cell: ({ row }) => {
      const u = row.original.user;
      if (!u) return h('span', { class: 'italic text-slate-400' }, t('system.security.login.userNotFound'));
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'font-medium text-slate-800' }, u.full_name),
        h('span', { class: 'text-xs text-slate-500' }, u.email)
      ]);
    }
  },
  {
    accessorKey: 'ip_address',
    header: t('system.common.ipAddress'),
    cell: ({ row }) => h('span', { class: 'font-mono text-sm' }, row.original.ip_address)
  },
  {
    accessorKey: 'login_at',
    header: t('system.security.login.columns.loginTime'),
    cell: ({ row }) => h('span', formatDateTime(row.original.login_at))
  },
  {
    accessorKey: 'logout_at',
    header: t('system.security.login.columns.sessionStatus'),
    cell: ({ row }) => {
      if (row.original.logout_at) {
        return h(Badge, { variant: 'secondary' }, () => t('system.security.login.finished'));
      }
      return h(Badge, { variant: 'success' }, () => t('system.security.login.active'));
    }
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
      <h3 class="text-base font-bold text-navy-internity">{{ t('system.security.login.title') }}</h3>
    </div>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1 max-w-md">
          <Input 
            v-model="filters.search" 
            :placeholder="t('system.security.login.searchPlaceholder')"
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
      <DialogContent class="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2">
            <Key class="w-5 h-5 text-navy-internity" />
            {{ t('system.security.login.detailTitle') }}
          </DialogTitle>
          <DialogDescription>
            {{ t('system.security.login.detailDescription') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isDetailLoading" class="flex justify-center py-8">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
        </div>
        <div v-else-if="detailData?.data" class="space-y-6">
          <div class="bg-slate-50 border border-slate-200 rounded-md p-4">
            <div class="flex flex-col gap-4">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 bg-teal-100 text-teal-800 rounded-full flex items-center justify-center font-bold text-lg">
                  {{ detailData.data.user ? detailData.data.user.full_name.charAt(0) : '?' }}
                </div>
                <div>
                  <p class="font-bold text-navy-internity text-lg">{{ detailData.data.user?.full_name || t('system.security.login.unknownUser') }}</p>
                  <p class="text-sm text-slate-500">{{ detailData.data.user?.email || '-' }}</p>
                </div>
              </div>
            </div>
          </div>

          <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.login.columns.sessionStatus') }}</dt>
              <dd>
                <Badge :variant="detailData.data.logout_at ? 'secondary' : 'success'">
                  {{ detailData.data.logout_at ? t('system.security.login.finished') : t('system.security.login.active') }}
                </Badge>
              </dd>
            </div>
            <div>
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.common.ipAddress') }}</dt>
              <dd class="text-sm font-mono text-slate-800">{{ detailData.data.ip_address }}</dd>
            </div>
            <div>
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.login.columns.loginTime') }}</dt>
              <dd class="text-sm text-slate-800">{{ formatDateTime(detailData.data.login_at) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.login.logoutTime') }}</dt>
              <dd class="text-sm text-slate-800">{{ detailData.data.logout_at ? formatDateTime(detailData.data.logout_at) : '-' }}</dd>
            </div>
            <div class="sm:col-span-2">
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.login.device') }}</dt>
              <dd class="text-sm text-slate-600 bg-slate-50 p-3 rounded border">{{ detailData.data.user_agent }}</dd>
            </div>
          </dl>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>
