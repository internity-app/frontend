<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { useLegalDocumentsQuery } from '@/hooks/Platform/LegalDocuments/legalDocument.queries';
import { usePublishLegalDocumentMutation } from '@/hooks/Platform/LegalDocuments/legalDocument.mutations';
import { FileText, Plus, UploadCloud } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { LegalDocument } from '@/types/Platform/LegalDocuments/legalDocument';

const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('legal-documents:create'));
const canPublish = computed(() => authStore.hasPermission('legal-documents:update'));

const pageIndex = ref(1);
const filters = ref<{ page: number; per_page: number; type?: string; is_published?: string }>({ 
  page: 1, per_page: 10, type: 'all', is_published: 'all' 
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page, per_page: filters.value.per_page };
  if (filters.value.type && filters.value.type !== 'all') f.type = filters.value.type;
  if (filters.value.is_published && filters.value.is_published !== 'all') f.is_published = filters.value.is_published;
  return f;
});

const { data, isLoading } = useLegalDocumentsQuery(queryFilters);
const { mutate: publishDocument } = usePublishLegalDocumentMutation();

const hasActiveFilters = computed(() => {
  return (filters.value.type !== undefined && filters.value.type !== 'all') ||
         (filters.value.is_published !== undefined && filters.value.is_published !== 'all');
});

// Kembali ke halaman 1 saat filter berubah agar tidak tertinggal di halaman yang sudah tidak ada
watch(() => [filters.value.type, filters.value.is_published], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, type: 'all', is_published: 'all' };
  pageIndex.value = 1;
};

const handlePublish = async (id: number) => {
  if (await confirmDialog({ title: 'Konfirmasi', message: 'Yakin ingin mempublikasikan dokumen ini? Dokumen yang terpublikasi akan menggantikan versi aktif sebelumnya.' })) {
    publishDocument(id);
  }
};

const getTypeName = (type: string) => {
  switch (type) {
    case 'terms_and_conditions': return 'Syarat & Ketentuan';
    case 'privacy_policy': return 'Kebijakan Privasi';
    default: return type;
  }
};

const columns: ColumnDef<LegalDocument>[] = [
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
    header: 'Judul Dokumen',
  },
  {
    accessorKey: 'version',
    header: 'Versi',
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => row.original.version),
  },
  {
    accessorKey: 'type',
    header: 'Tipe',
    cell: ({ row }) => h('span', getTypeName(row.original.type)),
  },
  {
    accessorKey: 'is_published',
    header: 'Status',
    cell: ({ row }) => h(Badge, { variant: row.original.is_published ? 'success' : 'secondary' }, () => row.original.is_published ? 'Aktif' : 'Draft'),
  },
  {
    accessorKey: 'created_at',
    header: 'Dibuat',
    cell: ({ row }) => h('span', new Date(row.original.created_at).toLocaleDateString()),
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canPublish.value && !row.original.is_published ? h(Button, {
          variant: 'outline', 
          size: 'icon', 
          title: 'Publikasi',
          onClick: () => handlePublish(row.original.id) 
        }, () => h(UploadCloud, { class: 'w-4 h-4' })) : null
      ]);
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
      title="Dokumen Legal"
      subtitle="Kelola versi dokumen Syarat & Ketentuan serta Kebijakan Privasi."
      :icon="FileText"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'platform.legal-documents.create' })">
          <Plus class="w-4 h-4" />
          Buat Draft Baru
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="w-full sm:w-48">
          <Select v-model="filters.type">
            <SelectTrigger>
              <SelectValue placeholder="Semua Tipe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Tipe</SelectItem>
              <SelectItem value="terms_and_conditions">Syarat & Ketentuan</SelectItem>
              <SelectItem value="privacy_policy">Kebijakan Privasi</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filters.is_published">
            <SelectTrigger>
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="1">Aktif (Published)</SelectItem>
              <SelectItem value="0">Draft</SelectItem>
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
