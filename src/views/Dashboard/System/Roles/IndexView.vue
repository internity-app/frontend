<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { getRoleTypeVariant } from '@/lib/role';
import { h, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useRolesQuery } from '@/hooks/System/Roles/role.queries';
import { useDeleteRoleMutation } from '@/hooks/System/Roles/role.mutations';
import { Shield, Plus, Edit, Trash2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Role } from '@/types/System/Roles/role';

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('rbac:create'));
const canUpdate = computed(() => authStore.hasPermission('rbac:update'));
const canDelete = computed(() => authStore.hasPermission('rbac:delete'));

const { data, isLoading } = useRolesQuery();
const { mutate: deleteRole, isPending: isDeleting } = useDeleteRoleMutation();

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: t('ui.confirm.title'), message: t('system.roles.index.confirmDelete') })) {
    deleteRole(id);
  }
};

const roleTypeLabel = (roleType: string | null | undefined): string => {
  const key = `system.roles.type.${roleType?.toLowerCase() ?? ''}`;
  return te(key) ? t(key) : roleType ?? '-';
};

const columns = computed<ColumnDef<Role>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('system.common.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    accessorKey: 'name',
    header: t('system.roles.columns.name'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.name),
  },
  {
    accessorKey: 'role_type',
    header: t('system.roles.columns.type'),
    cell: ({ row }) => h(Badge, { variant: getRoleTypeVariant(row.original.role_type), class: 'px-2.5 py-1' }, () => roleTypeLabel(row.original.role_type)),
  },
  {
    accessorKey: 'description',
    header: t('system.roles.columns.description'),
    cell: ({ row }) => h('span', { class: 'text-slate-500 text-sm' }, row.original.description || '-'),
  },
  {
    id: 'actions',
    header: t('system.common.action'),
    cell: ({ row }) => {
      const isSuperAdmin = row.original.role_type === 'admin';

      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('system.roles.managePermissions'),
          onClick: () => router.push({ name: 'system.roles.permissions', params: { id: row.original.id } }),
          disabled: isSuperAdmin
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('system.roles.delete'),
          onClick: () => handleDelete(row.original.id),
          disabled: isSuperAdmin || isDeleting.value
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('system.roles.index.title')"
      :subtitle="t('system.roles.index.subtitle')"
      :icon="Shield"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'system.roles.create' })">
          <Plus class="w-4 h-4" />
          {{ t('system.roles.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <div class="bg-white rounded-md border shadow-sm p-4 text-sm text-slate-500 mb-4">
      {{ t('system.roles.index.info') }}
    </div>

    <BaseTable
      :columns="columns"
      :data="data?.data || []"
      :is-loading="isLoading"
    />
  </div>
</template>
