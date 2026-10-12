<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { usePlatformAnnouncementsQuery } from '@/hooks/Platform/Announcements/platformAnnouncement.queries';
import { 
  useDeletePlatformAnnouncementMutation,
  useActivatePlatformAnnouncementMutation,
  useDeactivatePlatformAnnouncementMutation 
} from '@/hooks/Platform/Announcements/platformAnnouncement.mutations';
import { Megaphone, Plus, Trash, Edit, CheckCircle, XCircle } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { PlatformAnnouncement } from '@/types/Platform/Announcements/platformAnnouncement';

const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('platform-announcements:create'));
const canUpdate = computed(() => authStore.hasPermission('platform-announcements:update'));
const canDelete = computed(() => authStore.hasPermission('platform-announcements:delete'));

const pageIndex = ref(1);
const filters = ref<{ page: number; per_page: number; type?: string; severity?: string; is_active?: string; is_blocking?: string }>({ 
  page: 1, per_page: 10, type: 'all', severity: 'all', is_active: 'all', is_blocking: 'all' 
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page, per_page: filters.value.per_page };
  if (filters.value.type && filters.value.type !== 'all') f.type = filters.value.type;
  if (filters.value.severity && filters.value.severity !== 'all') f.severity = filters.value.severity;
  if (filters.value.is_active && filters.value.is_active !== 'all') f.is_active = filters.value.is_active;
  if (filters.value.is_blocking && filters.value.is_blocking !== 'all') f.is_blocking = filters.value.is_blocking;
  return f;
});

const { data, isLoading } = usePlatformAnnouncementsQuery(queryFilters);
const { mutate: deleteAnnouncement } = useDeletePlatformAnnouncementMutation();
const { mutate: activateAnnouncement } = useActivatePlatformAnnouncementMutation();
const { mutate: deactivateAnnouncement } = useDeactivatePlatformAnnouncementMutation();

const hasActiveFilters = computed(() => {
  return (filters.value.type !== undefined && filters.value.type !== 'all') ||
         (filters.value.severity !== undefined && filters.value.severity !== 'all') ||
         (filters.value.is_active !== undefined && filters.value.is_active !== 'all') ||
         (filters.value.is_blocking !== undefined && filters.value.is_blocking !== 'all');
});

// Kembali ke halaman 1 saat filter berubah agar tidak tertinggal di halaman yang sudah tidak ada
watch(() => [filters.value.type, filters.value.severity, filters.value.is_active, filters.value.is_blocking], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, type: 'all', severity: 'all', is_active: 'all', is_blocking: 'all' };
  pageIndex.value = 1;
};

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: 'Konfirmasi', message: 'Yakin ingin menghapus pengumuman ini?' })) {
    deleteAnnouncement(id);
  }
};

const handleToggleActive = async (row: PlatformAnnouncement) => {
  if (row.is_active) {
    if (await confirmDialog({ title: 'Konfirmasi', message: 'Yakin ingin menonaktifkan pengumuman ini?' })) {
      deactivateAnnouncement(row.id);
    }
  } else {
    if (await confirmDialog({ title: 'Konfirmasi', message: 'Yakin ingin mengaktifkan pengumuman ini?' })) {
      activateAnnouncement(row.id);
    }
  }
};

const getSeverityVariant = (severity: string): BadgeVariants['variant'] => {
  switch (severity) {
    case 'info': return 'outline';
    case 'warning': return 'warning';
    case 'critical': return 'destructive';
    default: return 'outline';
  }
};

const columns: ColumnDef<PlatformAnnouncement>[] = [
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
    accessorKey: 'type',
    header: 'Tipe',
    cell: ({ row }) => h('span', { class: 'capitalize' }, row.original.type),
  },
  {
    accessorKey: 'severity',
    header: 'Keparahan',
    cell: ({ row }) => h(Badge, { variant: getSeverityVariant(row.original.severity) }, () => row.original.severity),
  },
  {
    accessorKey: 'is_active',
    header: 'Status',
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => row.original.is_active ? 'Aktif' : 'Nonaktif'),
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
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: row.original.is_active ? 'Nonaktifkan' : 'Aktifkan',
          onClick: () => handleToggleActive(row.original) 
        }, () => row.original.is_active ? h(XCircle, { class: 'w-4 h-4' }) : h(CheckCircle, { class: 'w-4 h-4' })),
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          onClick: () => router.push({ name: 'platform.announcements.edit', params: { id: row.original.id } }) 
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
      title="Pengumuman Platform"
      subtitle="Kelola pengumuman global untuk seluruh pengguna platform."
      :icon="Megaphone"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'platform.announcements.create' })">
          <Plus class="w-4 h-4" />
          Buat Baru
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="w-full sm:w-40">
          <Select v-model="filters.type">
            <SelectTrigger>
              <SelectValue placeholder="Semua Tipe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Tipe</SelectItem>
              <SelectItem value="announcement">Pengumuman</SelectItem>
              <SelectItem value="maintenance">Maintenance</SelectItem>
              <SelectItem value="incident">Insiden</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-40">
          <Select v-model="filters.severity">
            <SelectTrigger>
              <SelectValue placeholder="Semua Keparahan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Keparahan</SelectItem>
              <SelectItem value="info">Info</SelectItem>
              <SelectItem value="warning">Warning</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-40">
          <Select v-model="filters.is_active">
            <SelectTrigger>
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="1">Aktif</SelectItem>
              <SelectItem value="0">Nonaktif</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-40">
          <Select v-model="filters.is_blocking">
            <SelectTrigger>
              <SelectValue placeholder="Semua Pemblokiran" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Pemblokiran</SelectItem>
              <SelectItem value="1">Memblokir</SelectItem>
              <SelectItem value="0">Tidak Memblokir</SelectItem>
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
