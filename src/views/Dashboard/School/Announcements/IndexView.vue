<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { useSchoolAnnouncementsQuery } from '@/hooks/School/Announcements/announcement.queries';
import { useDeleteAnnouncementMutation } from '@/hooks/School/Announcements/announcement.mutations';
import { Megaphone, Plus, Trash, Edit } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { SchoolAnnouncement, AnnouncementStatus } from '@/types/School/Announcements/announcement';

const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('announcements:create'));
const canUpdate = computed(() => authStore.hasPermission('announcements:update'));
const canDelete = computed(() => authStore.hasPermission('announcements:delete'));

const currentPage = ref(1);
const perPage = ref(10);
const search = ref('');
const filterType = ref<'all' | 'announcement' | 'vacancy'>('all');
const filterStatus = ref<'all' | AnnouncementStatus>('all');
const debouncedSearch = useDebounce(search, 400);

// Backend: status hanya berlaku untuk pengelola (announcements:create/update)
const STATUS_OPTIONS: { value: AnnouncementStatus; label: string }[] = [
  { value: 'published', label: 'Terbit' },
  { value: 'scheduled', label: 'Terjadwal' },
  { value: 'expired', label: 'Kedaluwarsa' },
  { value: 'draft', label: 'Draft' },
];
const STATUS_LABELS: Record<AnnouncementStatus, string> = {
  published: 'Terbit',
  scheduled: 'Terjadwal',
  expired: 'Kedaluwarsa',
  draft: 'Draft',
};
const STATUS_VARIANTS: Record<AnnouncementStatus, BadgeVariants['variant']> = {
  published: 'success',
  scheduled: 'warning',
  expired: 'secondary',
  draft: 'outline',
};

const queryFilters = computed(() => {
  // manage=1: tampilkan juga draft, terjadwal, dan kedaluwarsa (khusus pengelola)
  const f: Record<string, string | number> = { page: currentPage.value, per_page: perPage.value, manage: 1 };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterType.value !== 'all') f.type = filterType.value;
  if (filterStatus.value !== 'all') f.status = filterStatus.value;
  return f;
});

// Filter berubah → kembali ke halaman 1
watch([debouncedSearch, filterType, filterStatus], () => {
  currentPage.value = 1;
});

const { data, isLoading } = useSchoolAnnouncementsQuery(queryFilters);
const { mutate: deleteAnnouncement } = useDeleteAnnouncementMutation();

const hasActiveFilters = computed(() => search.value.trim() !== '' || filterType.value !== 'all' || filterStatus.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  filterType.value = 'all';
  filterStatus.value = 'all';
  currentPage.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  currentPage.value = 1;
};

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: 'Konfirmasi', message: 'Yakin ingin menghapus pengumuman ini?' })) {
    deleteAnnouncement(id);
  }
};

const columns: ColumnDef<SchoolAnnouncement>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (currentPage.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'title',
    header: 'Judul',
  },
  {
    accessorKey: 'type',
    header: 'Tipe',
    cell: ({ row }) => {
      const type = row.original.type;
      return h(Badge, { variant: type === 'vacancy' ? 'teal' : 'navy' }, () => type === 'vacancy' ? 'Lowongan' : 'Pengumuman');
    }
  },
  {
    accessorKey: 'target_type',
    header: 'Target',
    cell: ({ row }) => {
      const target = row.original.target_type;
      return h('span', target === 'all_school' ? 'Semua' : 'Jurusan Spesifik');
    }
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.original.status;
      if (!status) return h('span', '-');
      return h(Badge, { variant: STATUS_VARIANTS[status] }, () => STATUS_LABELS[status]);
    }
  },
  {
    accessorKey: 'created_at',
    header: 'Tanggal Dibuat',
    cell: ({ row }) => {
      return h('span', new Date(row.original.created_at).toLocaleDateString());
    }
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon', 
          onClick: () => router.push({ name: 'school.announcements.edit', params: { id: row.original.id } }) 
        }, () => h(Edit, { class: 'w-4 h-4' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon', 
          onClick: () => handleDelete(row.original.id) 
        }, () => h(Trash, { class: 'w-4 h-4' }))
      ]);
    }
  }
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Manajemen Pengumuman"
      subtitle="Kelola pengumuman dan lowongan magang sekolah."
      :icon="Megaphone"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.announcements.create' })">
          <Plus class="w-4 h-4" />
          Buat Baru
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input 
            v-model="search" 
            placeholder="Cari judul pengumuman..." 
            class="w-full"
          />
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filterType">
            <SelectTrigger>
              <SelectValue placeholder="Semua Tipe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Tipe</SelectItem>
              <SelectItem value="announcement">Pengumuman</SelectItem>
              <SelectItem value="vacancy">Lowongan</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filterStatus">
            <SelectTrigger>
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem v-for="opt in STATUS_OPTIONS" :key="opt.value" :value="opt.value">{{ opt.label }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="data?.data?.data || []"
      :is-loading="isLoading"
      :page-index="currentPage"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="perPage"
      :can-previous-page="currentPage > 1"
      :can-next-page="currentPage < (data?.data?.meta?.last_page || 1)"
      @update:page-index="(val: number) => currentPage = val"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>






