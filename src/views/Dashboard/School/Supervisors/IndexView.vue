<script setup lang="ts">
import { h, ref, computed, toRef, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useSupervisorsQuery } from '@/hooks/School/Supervisors/supervisor.queries';
import { useDeleteSupervisorMutation } from '@/hooks/School/Supervisors/supervisor.mutations';
import { UsersRound, Plus, Edit, Trash2 } from 'lucide-vue-next';
import { confirmDialog } from '@/lib/confirm';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Supervisor, SupervisorFilters } from '@/types/School/Supervisors/supervisor';

const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('school-users:create'));
const canUpdate = computed(() => authStore.hasPermission('school-users:update'));
const canDelete = computed(() => authStore.hasPermission('school-users:delete'));
const pageIndex = ref(1);

const filters = ref<SupervisorFilters>({
  page: 1,
  per_page: 10,
  search: ''
});

const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);

// Kembali ke halaman 1 saat kata kunci berubah agar tidak tertinggal di halaman yang sudah tidak ada
watch(debouncedSearch, () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  return f as SupervisorFilters;
});

const { data, isLoading } = useSupervisorsQuery(queryFilters as unknown as import('vue').Ref<SupervisorFilters>);
const { mutate: deleteSupervisor, isPending: isDeleting } = useDeleteSupervisorMutation();

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '');
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '' };
  pageIndex.value = 1;
};

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};

const handlePerPageChange = (newPerPage: number) => {
  filters.value.per_page = newPerPage;
  filters.value.page = 1;
  pageIndex.value = 1;
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.supervisors.edit', params: { id } });
};

const handleDelete = async (id: number) => {
  const confirmed = await confirmDialog({
    title: 'Hapus Pembimbing',
    message: 'Apakah Anda yakin ingin menghapus akun guru pembimbing ini?'
  });
  if (confirmed) {
    deleteSupervisor(id);
  }
};

const columns: ColumnDef<Supervisor>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'employee_number',
    header: 'NIP',
    cell: ({ row }) => h('span', { class: 'font-semibold text-slate-700' }, row.original.employee_number)
  },
  {
    id: 'full_name',
    header: 'Nama Pembimbing',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.email || '-')
    ])
  },
  {
    id: 'phone',
    header: 'Telepon',
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.phone_number || '-')
  },
  {
    accessorKey: 'is_active',
    header: 'Status Akun',
    cell: ({ row }) => {
      const isActive = row.original.is_active;
      return h(Badge, { variant: isActive ? 'default' : 'secondary' }, () => (isActive ? 'Aktif' : 'Nonaktif'));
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
          title: 'Edit',
          onClick: () => handleEdit(row.original.id)
        }, () => h(Edit, { class: 'w-4 h-4 text-teal-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: 'Hapus',
          disabled: isDeleting.value,
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Guru Pembimbing"
      subtitle="Kelola data guru pembimbing (supervisor) sekolah."
      :icon="UsersRound"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.supervisors.create' })">
          <Plus class="w-4 h-4 " /> Tambah Pembimbing
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1 max-w-md">
          <Input 
            v-model="filters.search" 
            placeholder="Cari nama atau NIP..." 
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
  </div>
</template>
