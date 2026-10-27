<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { getRoleTypeVariant } from '@/lib/role';
import { usePagination } from '@/composables/Common/usePagination';
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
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
import { Users, Plus, Edit, Trash2, Ban, CheckCircle } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { User, UserFilters } from '@/types/System/Users/user';
import SuspendUserDialog from './_components/SuspendUserDialog.vue';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const canCreate = computed(() => ['school-users:create', 'rbac:create', 'companies:create'].some(authStore.hasPermission));
const canUpdate = computed(() => ['school-users:update', 'companies:update', 'rbac:create'].some(authStore.hasPermission));
const canDelete = computed(() => ['school-users:delete', 'rbac:delete'].some(authStore.hasPermission));
const canSuspend = computed(() => ['school-users:update', 'rbac:update'].some(authStore.hasPermission));

/**
 * Pengguna perusahaan mitra tampil di daftar sekolah tetapi tidak punya school_id, jadi backend menolak
 * ubah dan hapus dari akun sekolah (ensureUserCanBeMutatedByActor). Suspend dan aktifkan kembali tetap boleh.
 */
const isMutableUser = (user: User) => authStore.user?.role_type === 'admin' || user.role_type !== 'company';

const suspendTarget = ref<User | null>(null);
const showSuspendDialog = ref(false);

const filters = ref<UserFilters>({
  search: '', role_id: 'all', role_type: 'all'
});

const queryFilters = computed<UserFilters>(() => {
  const f: UserFilters = { page: pageIndex.value, per_page: perPage.value };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.role_id && filters.value.role_id !== 'all') f.role_id = filters.value.role_id;
  if (filters.value.role_type && filters.value.role_type !== 'all') f.role_type = filters.value.role_type;
  return f;
});

const { data: filterOptions } = useUserFilterOptionsQuery();
const { data, isLoading } = useUsersQuery(queryFilters);
const { mutate: deleteUser, isPending: isDeleting } = useDeleteUserMutation();
const { mutate: unsuspendUser, isPending: isUnsuspending } = useUnsuspendUserMutation();

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
        (filters.value.role_id !== undefined && filters.value.role_id !== 'all') ||
        (filters.value.role_type !== undefined && filters.value.role_type !== 'all');
});

watch(() => [filters.value.search, filters.value.role_id, filters.value.role_type], resetPage);

const handleResetFilters = () => {
  filters.value = { search: '', role_id: 'all', role_type: 'all' };
  resetPagination();
};

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('system.users.index.confirmDelete') }, () => deleteUser(id));
};

const openSuspendDialog = (user: User) => {
  suspendTarget.value = user;
  showSuspendDialog.value = true;
};

const handleUnsuspend = (user: User) => {
  confirmThen({ title: t('system.users.index.unsuspendTitle'), message: t('system.users.index.unsuspendMessage', { name: user.full_name }) }, () => unsuspendUser(user.id));
};

const columns = computed<ColumnDef<User>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('system.common.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'name',
    header: t('system.users.columns.name'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.full_name),
      h('span', { class: 'text-xs text-slate-500' }, row.original.username)
    ])
  },
  {
    accessorKey: 'email',
    header: t('system.users.columns.email'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, row.original.email)
  },
  {
    id: 'roles',
    header: t('system.users.columns.roles'),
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
    header: t('system.users.columns.status'),
    cell: ({ row }) => {
      if (row.original.is_suspended) {
        return h('div', { class: 'flex flex-col gap-1' }, [
          h(Badge, { variant: 'destructive', class: 'w-fit' }, () => t('system.users.status.suspended')),
          row.original.suspension_reason && h('span', { class: 'text-xs text-slate-500 line-clamp-2', title: row.original.suspension_reason }, row.original.suspension_reason)
        ]);
      }
      return h(Badge, { variant: row.original.is_active === false ? 'secondary' : 'success' }, () => (row.original.is_active === false ? t('system.users.status.inactive') : t('system.users.status.active')));
    }
  },
  {
    id: 'actions',
    header: t('system.common.action'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canSuspend.value && row.original.id !== authStore.user?.id && (row.original.is_suspended
          ? h(Button, {
            variant: 'outline',
            size: 'icon',
            title: t('system.users.actions.unsuspend'),
            disabled: isUnsuspending.value,
            onClick: () => handleUnsuspend(row.original)
          }, () => h(CheckCircle, { class: 'w-4 h-4 text-teal-600' }))
          : h(Button, {
            variant: 'destructive',
            size: 'icon',
            title: t('system.users.actions.suspend'),
            onClick: () => openSuspendDialog(row.original)
          }, () => h(Ban, { class: 'w-4 h-4' }))),
        canUpdate.value && isMutableUser(row.original) && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('system.users.actions.edit'),
          onClick: () => router.push({ name: 'system.users.edit', params: { id: row.original.id } })
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && row.original.id !== authStore.user?.id && isMutableUser(row.original) && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('system.users.actions.delete'),
          disabled: isDeleting.value,
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('system.users.index.title')"
      :subtitle="t('system.users.index.subtitle')"
      :icon="Users"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'system.users.create' })">
          <Plus class="w-4 h-4" />
          {{ t('system.users.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input 
            v-model="filters.search" 
            :placeholder="t('system.users.index.searchPlaceholder')"
            class="w-full"
          />
        </div>
        
        <div class="w-full sm:w-48">
          <Select v-model="filters.role_type">
            <SelectTrigger>
              <SelectValue :placeholder="t('system.users.index.allTypes')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('system.users.index.allTypes') }}</SelectItem>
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
              <SelectValue :placeholder="t('system.users.index.allRoles')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('system.users.index.allRoles') }}</SelectItem>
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
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />

    <SuspendUserDialog v-model:open="showSuspendDialog" :user="suspendTarget" />
  </div>
</template>
