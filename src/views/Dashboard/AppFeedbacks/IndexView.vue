<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { useUserAppFeedbacksQuery } from '@/hooks/AppFeedbacks/appFeedback.queries';
import { MessageSquare, Plus, Eye } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { AppFeedback } from '@/types/AppFeedbacks/appFeedback';

const router = useRouter();
const pageIndex = ref(1);

const filters = ref<{ page: number; per_page: number; search?: string; status?: string; category?: string; client_type?: string }>({
  page: 1, per_page: 10, search: '', status: 'all', category: 'all', client_type: 'all'
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page, per_page: filters.value.per_page };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.status && filters.value.status !== 'all') f.status = filters.value.status;
  if (filters.value.category && filters.value.category !== 'all') f.category = filters.value.category;
  if (filters.value.client_type && filters.value.client_type !== 'all') f.client_type = filters.value.client_type;
  return f;
});

const { data, isLoading } = useUserAppFeedbacksQuery(queryFilters as unknown as import('vue').Ref<import('@/types/AppFeedbacks/appFeedback').AppFeedbackFilters>);

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
         (filters.value.status !== undefined && filters.value.status !== 'all') ||
         (filters.value.category !== undefined && filters.value.category !== 'all') ||
         (filters.value.client_type !== undefined && filters.value.client_type !== 'all');
});

// Kembali ke halaman 1 saat filter berubah agar tidak tertinggal di halaman yang sudah tidak ada
watch(() => [filters.value.search, filters.value.status, filters.value.category, filters.value.client_type], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '', status: 'all', category: 'all', client_type: 'all' };
  pageIndex.value = 1;
};

const getStatusVariant = (s: string): BadgeVariants['variant'] => {
  switch (s) {
    case 'pending': return 'warning';
    case 'in_investigation': return 'teal';
    case 'resolved': return 'success';
    case 'rejected': return 'destructive';
    default: return 'outline';
  }
};

const getStatusLabel = (status: string): string => {
  switch (status) {
    case 'pending': return 'Menunggu';
    case 'in_investigation': return 'Dalam Investigasi';
    case 'resolved': return 'Selesai';
    case 'rejected': return 'Ditolak';
    default: return status;
  }
};

const columns: ColumnDef<AppFeedback>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * filters.value.per_page + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'title',
    header: 'Judul',
  },
  {
    accessorKey: 'category',
    header: 'Kategori',
    cell: ({ row }) => h('span', { class: 'capitalize' }, row.original.category),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => h(Badge, { variant: getStatusVariant(row.original.status) }, () => getStatusLabel(row.original.status)),
  },
  {
    accessorKey: 'created_at',
    header: 'Tanggal Dibuat',
    cell: ({ row }) => h('span', new Date(row.original.created_at).toLocaleDateString()),
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h(Button, {
        variant: 'outline',
        size: 'icon',
        title: 'Detail',
        onClick: () => router.push({ name: 'app-feedbacks.detail', params: { id: row.original.id } })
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
  <div class="space-y-6">
    <PageHeader
      title="Umpan Balik Saya"
      subtitle="Pantau riwayat saran atau laporan masalah yang telah Anda kirim."
      :icon="MessageSquare"
    >
      <template #action>
        <Button variant="navy" @click="router.push({ name: 'app-feedbacks.create' })">
          <Plus class="w-4 h-4" />
          Buat Baru
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input 
            v-model="filters.search" 
            placeholder="Cari judul..." 
            class="w-full"
          />
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filters.category">
            <SelectTrigger>
              <SelectValue placeholder="Semua Kategori" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Kategori</SelectItem>
              <SelectItem value="bug">Bug / Masalah</SelectItem>
              <SelectItem value="suggestion">Saran / Ide</SelectItem>
              <SelectItem value="other">Lainnya</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filters.status">
            <SelectTrigger>
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="pending">Menunggu</SelectItem>
              <SelectItem value="in_investigation">Dalam Investigasi</SelectItem>
              <SelectItem value="resolved">Selesai</SelectItem>
              <SelectItem value="rejected">Ditolak</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filters.client_type">
            <SelectTrigger>
              <SelectValue placeholder="Semua Klien" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Klien</SelectItem>
              <SelectItem value="web">Web</SelectItem>
              <SelectItem value="mobile">Mobile</SelectItem>
            </SelectContent>
          </Select>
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
      :per-page="filters.per_page"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
