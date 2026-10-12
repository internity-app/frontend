<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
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

const pageIndex = ref(1);
const filters = ref<LoginHistoryFilters>({
  page: 1, per_page: 10, search: ''
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (filters.value.search) f.search = filters.value.search;
  return f as LoginHistoryFilters;
});

const { data, isLoading } = useLoginHistoriesQuery(queryFilters as unknown as import('vue').Ref<LoginHistoryFilters>);

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '');
});

// Kembali ke halaman 1 saat filter berubah agar tidak tertinggal di halaman yang sudah tidak ada
watch(() => filters.value.search, () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '' };
  pageIndex.value = 1;
};

// Modal Detail Logic
const isModalOpen = ref(false);
const selectedHistoryId = ref<number | null>(null);

const { data: detailData, isLoading: isDetailLoading } = useLoginHistoryDetailQuery(selectedHistoryId);

const openDetail = (id: number) => {
  selectedHistoryId.value = id;
  isModalOpen.value = true;
};

const columns: ColumnDef<LoginHistory>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'user',
    header: 'Pengguna',
    cell: ({ row }) => {
      const u = row.original.user;
      if (!u) return h('span', { class: 'italic text-slate-400' }, 'User tidak ditemukan');
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'font-medium text-slate-800' }, u.full_name),
        h('span', { class: 'text-xs text-slate-500' }, u.email)
      ]);
    }
  },
  {
    accessorKey: 'ip_address',
    header: 'IP Address',
    cell: ({ row }) => h('span', { class: 'font-mono text-sm' }, row.original.ip_address)
  },
  {
    accessorKey: 'login_at',
    header: 'Waktu Login',
    cell: ({ row }) => h('span', new Date(row.original.login_at).toLocaleString('id-ID'))
  },
  {
    accessorKey: 'logout_at',
    header: 'Status Sesi',
    cell: ({ row }) => {
      if (row.original.logout_at) {
        return h(Badge, { variant: 'secondary' }, () => 'Selesai');
      }
      return h(Badge, { variant: 'success' }, () => 'Aktif');
    }
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h(Button, {
        variant: 'outline',
        size: 'icon',
        onClick: () => openDetail(row.original.id)
      }, () => h(Eye, { class: 'w-4 h-4' }));
    }
  }
];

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
    <!-- Title Card -->
    <div class="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <h3 class="text-base font-bold text-navy-internity">Riwayat Login</h3>
    </div>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1 max-w-md">
          <Input 
            v-model="filters.search" 
            placeholder="Cari email pengguna..." 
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

    <!-- Detail Modal -->
    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="sm:max-w-xl w-full">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2">
            <Key class="w-5 h-5 text-navy-internity" />
            Detail Sesi Login
          </DialogTitle>
          <DialogDescription>
            Informasi lengkap mengenai rekaman aktivitas login pengguna.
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
                  <p class="font-bold text-navy-internity text-lg">{{ detailData.data.user?.full_name || 'User Tidak Diketahui' }}</p>
                  <p class="text-sm text-slate-500">{{ detailData.data.user?.email || '-' }}</p>
                </div>
              </div>
            </div>
          </div>

          <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">Status Sesi</dt>
              <dd>
                <Badge :variant="detailData.data.logout_at ? 'secondary' : 'success'">
                  {{ detailData.data.logout_at ? 'Selesai' : 'Aktif' }}
                </Badge>
              </dd>
            </div>
            <div>
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">IP Address</dt>
              <dd class="text-sm font-mono text-slate-800">{{ detailData.data.ip_address }}</dd>
            </div>
            <div>
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">Waktu Login</dt>
              <dd class="text-sm text-slate-800">{{ new Date(detailData.data.login_at).toLocaleString('id-ID') }}</dd>
            </div>
            <div>
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">Waktu Logout</dt>
              <dd class="text-sm text-slate-800">{{ detailData.data.logout_at ? new Date(detailData.data.logout_at).toLocaleString('id-ID') : '-' }}</dd>
            </div>
            <div class="sm:col-span-2">
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">User Agent / Perangkat</dt>
              <dd class="text-sm text-slate-600 bg-slate-50 p-3 rounded border">{{ detailData.data.user_agent }}</dd>
            </div>
          </dl>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>
