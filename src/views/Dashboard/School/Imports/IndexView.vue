<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { useImportBatchesQuery } from '@/hooks/School/Imports/importBatch.queries';
import { UploadCloud, AlertCircle, CheckCircle2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { ImportBatch, ImportBatchFilters } from '@/types/School/Imports/importBatch';
import ErrorLogModal from './_components/ErrorLogModal.vue';

const pageIndex = ref(1);

const filters = ref<ImportBatchFilters>({
  page: 1, per_page: 10, type: 'all', status: 'all'
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (filters.value.type && filters.value.type !== 'all') f.type = filters.value.type;
  if (filters.value.status && filters.value.status !== 'all') f.status = filters.value.status;
  return f as ImportBatchFilters;
});

const { data, isLoading } = useImportBatchesQuery(queryFilters as unknown as import('vue').Ref<ImportBatchFilters>);

const hasActiveFilters = computed(() => {
  return (filters.value.type !== undefined && filters.value.type !== 'all') ||
         (filters.value.status !== undefined && filters.value.status !== 'all');
});

// Kembali ke halaman 1 saat filter berubah agar tidak tertinggal di halaman yang sudah tidak ada
watch(() => [filters.value.type, filters.value.status], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, type: 'all', status: 'all' };
  pageIndex.value = 1;
};

// Modal Logic
const isErrorModalOpen = ref(false);
const selectedBatchId = ref<number | null>(null);

const openErrorLog = (id: number) => {
  selectedBatchId.value = id;
  isErrorModalOpen.value = true;
};

const getStatusVariant = (status: string) => {
  switch (status) {
    case 'completed': return 'success';
    case 'failed': return 'destructive';
    case 'processing': return 'teal';
    default: return 'warning';
  }
};

const columns: ColumnDef<ImportBatch>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'type',
    header: 'Jenis Data',
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity capitalize' }, row.original.type)
  },
  {
    accessorKey: 'status',
    header: 'Status Pemrosesan',
    cell: ({ row }) => h(Badge, { variant: getStatusVariant(row.original.status), class: 'uppercase tracking-wider' }, () => row.original.status)
  },
  {
    id: 'progress',
    header: 'Statistik Baris',
    cell: ({ row }) => {
      const r = row.original;
      return h('div', { class: 'flex flex-col gap-1 text-xs' }, [
        h('span', { class: 'text-slate-600' }, `Total: ${r.total_rows} baris`),
        h('span', { class: 'text-emerald-600 font-medium' }, `Sukses: ${r.success_count}`),
        r.failed_count > 0 ? h('span', { class: 'text-red-600 font-bold' }, `Gagal: ${r.failed_count}`) : null,
      ]);
    }
  },
  {
    accessorKey: 'created_at',
    header: 'Tanggal Unggah',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, new Date(row.original.created_at).toLocaleString('id-ID'))
  },
  {
    id: 'actions',
    header: 'Log Error',
    cell: ({ row }) => {
      if (row.original.failed_count > 0) {
        return h(Button, {
          variant: 'outline',
          size: 'sm',
          class: 'text-red-600 border-red-200 hover:bg-red-50',
          onClick: () => openErrorLog(row.original.id)
        }, () => [h(AlertCircle, { class: 'w-4 h-4' }), 'Lihat Log']);
      }
      if (row.original.status === 'completed') {
        return h('div', { class: 'flex items-center text-emerald-600 text-xs font-bold' }, [
          h(CheckCircle2, { class: 'w-4 h-4 mr-1' }), 'Sempurna'
        ]);
      }
      return h('span', { class: 'text-slate-400 text-xs italic' }, '-');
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
      title="Riwayat Impor Data"
      subtitle="Pantau status pemrosesan unggahan file Excel (Siswa, Penempatan) dan lihat log kegagalannya."
      :icon="UploadCloud"
    />

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="w-full sm:w-48">
          <Select v-model="filters.type">
            <SelectTrigger>
              <SelectValue placeholder="Semua Jenis" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Jenis</SelectItem>
              <SelectItem value="students">Siswa</SelectItem>
              <SelectItem value="placements">Penempatan</SelectItem>
              <SelectItem value="companies">Perusahaan</SelectItem>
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
              <SelectItem value="processing">Diproses</SelectItem>
              <SelectItem value="completed">Selesai</SelectItem>
              <SelectItem value="failed">Gagal</SelectItem>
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
      :per-page="filters.per_page || 10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />

    <ErrorLogModal v-model:open="isErrorModalOpen" :batch-id="selectedBatchId" />
  </div>
</template>
