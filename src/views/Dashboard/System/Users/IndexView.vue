<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { getRoleTypeVariant } from '@/lib/role';
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { useUsersQuery, useUserFilterOptionsQuery } from '@/hooks/System/Users/user.queries';
import { useDeleteUserMutation, useUnsuspendUserMutation } from '@/hooks/System/Users/user.mutations';
import { Users, Plus, Edit, Trash, Ban, ShieldCheck } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { User, UserFilters } from '@/types/System/Users/user';
import SuspendUserDialog from './_components/SuspendUserDialog.vue';

const router = useRouter();
const authStore = useAuthStore();
const pageIndex = ref(1);

const canCreate = computed(() => ['school-users:create', 'rbac:create', 'companies:create'].some(authStore.hasPermission));
const canUpdate = computed(() => ['school-users:update', 'companies:update', 'rbac:create'].some(authStore.hasPermission));
const canDelete = computed(() => ['school-users:delete', 'rbac:delete'].some(authStore.hasPermission));
const canSuspend = computed(() => ['school-users:update', 'rbac:update'].some(authStore.hasPermission));

const suspendTarget = ref<User | null>(null);
const showSuspendDialog = ref(false);

const filters = ref<UserFilters>({
  page: 1, per_page: 10, search: '', role_id: 'all', role_type: 'all'
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.role_id && filters.value.role_id !== 'all') f.role_id = filters.value.role_id;
  if (filters.value.role_type && filters.value.role_type !== 'all') f.role_type = filters.value.role_type;
  return f as UserFilters;
});

const { data: filterOptions } = useUserFilterOptionsQuery();
const { data, isLoading } = useUsersQuery(queryFilters as unknown as import('vue').Ref<UserFilters>);
const { mutate: deleteUser, isPending: isDeleting } = useDeleteUserMutation();
const { mutate: unsuspendUser, isPending: isUnsuspending } = useUnsuspendUserMutation();

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
        (filters.value.role_id !== undefined && filters.value.role_id !== 'all') ||
        (filters.value.role_type !== undefined && filters.value.role_type !== 'all');
});

watch(() => [filters.value.search, filters.value.role_id, filters.value.role_type], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '', role_id: 'all', role_type: 'all' };
  pageIndex.value = 1;
};

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: 'Konfirmasi', message: 'Yakin ingin menghapus pengguna ini?' })) {
    deleteUser(id);
  }
};

const openSuspendDialog = (user: User) => {
  suspendTarget.value = user;
  showSuspendDialog.value = true;
};

const handleUnsuspend = async (user: User) => {
  if (await confirmDialog({ title: 'Pulihkan Akun', message: `Pulihkan akun ${user.full_name}? Pengguna dapat masuk kembali.` })) {
    unsuspendUser(user.id);
  }
};

const columns: ColumnDef<User>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'name',
    header: 'Nama Pengguna',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.full_name),
      h('span', { class: 'text-xs text-slate-500' }, row.original.username)
    ])
  },
  {
    accessorKey: 'email',
    header: 'Email',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, row.original.email)
  },
  {
    id: 'roles',
    header: 'Peran',
    cell: ({ row }) => {
      const roles = row.original.roles || [];
      if (roles.length === 0) return h('span', { class: 'text-xs text-slate-400 italic' }, '-');
      return h('div', { class: 'flex flex-wrap gap-1' }, 
        roles.map(r => h(Badge, { variant: getRoleTypeVariant(typeof r === 'string' ? row.original.role_type : r.role_type), class: 'px-2.5 py-1' }, () => typeof r === 'string' ? r : r.name))
      );
    }
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => {
      if (row.original.is_suspended) {
        return h('div', { class: 'flex flex-col gap-1' }, [
          h(Badge, { variant: 'destructive', class: 'w-fit' }, () => 'Ditangguhkan'),
          row.original.suspension_reason && h('span', { class: 'text-xs text-slate-500 line-clamp-2', title: row.original.suspension_reason }, row.original.suspension_reason)
        ]);
      }
      return h(Badge, { variant: row.original.is_active === false ? 'secondary' : 'success' }, () => (row.original.is_active === false ? 'Nonaktif' : 'Aktif'));
    }
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canSuspend.value && row.original.id !== authStore.user?.id && (row.original.is_suspended
          ? h(Button, {
            variant: 'outline',
            size: 'icon',
            title: 'Pulihkan Akun',
            disabled: isUnsuspending.value,
            onClick: () => handleUnsuspend(row.original)
          }, () => h(ShieldCheck, { class: 'w-4 h-4 text-teal-600' }))
          : h(Button, {
            variant: 'outline',
            size: 'icon',
            title: 'Tangguhkan Akun',
            onClick: () => openSuspendDialog(row.original)
          }, () => h(Ban, { class: 'w-4 h-4 text-red-500' }))),
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Edit Pengguna',
          onClick: () => router.push({ name: 'system.users.edit', params: { id: row.original.id } })
        }, () => h(Edit, { class: 'w-4 h-4' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: 'Hapus Pengguna',
          disabled: isDeleting.value,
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
      title="Manajemen Pengguna"
      subtitle="Kelola seluruh pengguna sistem, tipe akun, dan penugasan peran."
      :icon="Users"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'system.users.create' })">
          <Plus class="w-4 h-4" />
          Tambah Pengguna
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input 
            v-model="filters.search" 
            placeholder="Cari nama, username, atau email..." 
            class="w-full"
          />
        </div>
        
        <div class="w-full sm:w-48">
          <Select v-model="filters.role_type">
            <SelectTrigger>
              <SelectValue placeholder="Semua Tipe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Tipe</SelectItem>
              <SelectItem 
                v-for="rt in filterOptions?.data?.role_types || []" 
                :key="rt.value" 
                :value="rt.value"
                class="capitalize"
              >
                {{ rt.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-48">
          <Select v-model="filters.role_id">
            <SelectTrigger>
              <SelectValue placeholder="Semua Peran" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Peran</SelectItem>
              <SelectItem 
                v-for="role in filterOptions?.data?.roles || []" 
                :key="role.id.toString()" 
                :value="role.id.toString()"
              >
                {{ role.name }}
              </SelectItem>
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

    <SuspendUserDialog v-model:open="showSuspendDialog" :user="suspendTarget" />
  </div>
</template>
