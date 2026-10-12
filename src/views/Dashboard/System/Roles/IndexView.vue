<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { getRoleTypeLabel, getRoleTypeVariant } from '@/lib/role';
import { h, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useRolesQuery } from '@/hooks/System/Roles/role.queries';
import { useDeleteRoleMutation } from '@/hooks/System/Roles/role.mutations';
import { Shield, Plus, Key, Trash } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Role } from '@/types/System/Roles/role';

const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('rbac:create'));
const canUpdate = computed(() => authStore.hasPermission('rbac:update'));
const canDelete = computed(() => authStore.hasPermission('rbac:delete'));

const { data, isLoading } = useRolesQuery();
const { mutate: deleteRole, isPending: isDeleting } = useDeleteRoleMutation();

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: 'Konfirmasi', message: 'Apakah Anda yakin ingin menghapus peran ini?' })) {
    deleteRole(id);
  }
};

const columns: ColumnDef<Role>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    accessorKey: 'name',
    header: 'Nama Peran',
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.name),
  },
  {
    accessorKey: 'role_type',
    header: 'Tipe Grup',
    cell: ({ row }) => h(Badge, { variant: getRoleTypeVariant(row.original.role_type), class: 'px-2.5 py-1' }, () => getRoleTypeLabel(row.original.role_type)),
  },
  {
    accessorKey: 'description',
    header: 'Deskripsi',
    cell: ({ row }) => h('span', { class: 'text-slate-500 text-sm' }, row.original.description || '-'),
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      const isSuperAdmin = row.original.name.toLowerCase() === 'super-admin';

      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Kelola Hak Akses',
          onClick: () => router.push({ name: 'system.roles.permissions', params: { id: row.original.id } }),
          disabled: isSuperAdmin
        }, () => h(Key, { class: 'w-4 h-4' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: 'Hapus Peran',
          onClick: () => handleDelete(row.original.id),
          disabled: isSuperAdmin || isDeleting.value
        }, () => h(Trash, { class: 'w-4 h-4' }))
      ]);
    }
  }
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Manajemen Peran & Akses"
      subtitle="Kelola daftar peran pengguna dan hak akses sistem (RBAC)."
      :icon="Shield"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'system.roles.create' })">
          <Plus class="w-4 h-4" />
          Buat Peran Baru
        </Button>
      </template>
    </PageHeader>

    <div class="bg-white rounded-md border shadow-sm p-4 text-sm text-slate-500 mb-4">
      Menampilkan daftar seluruh peran yang tersedia di platform. Akses Super Admin tidak dapat diubah atau dihapus secara manual dari antarmuka ini.
    </div>

    <BaseTable
      :columns="columns"
      :data="data?.data || []"
      :is-loading="isLoading"
    />
  </div>
</template>
