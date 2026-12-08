<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { getRoleTypeVariant } from '@/lib/display';
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { useRoleAccess } from '@/composables/Common/useRoleAccess';
import PageHeader from '@/components/shared/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { useRolesQuery } from '@/hooks/System/Roles/role.queries';
import { useDeleteRoleMutation } from '@/hooks/System/Roles/role.mutations';
import { Shield, Plus, Edit, Trash2 } from '@lucide/vue';
import type { Role } from '@/types/System/Roles/role';

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();
const { canSyncRole, canDeleteRole } = useRoleAccess();

const canCreate = computed(() => authStore.hasPermission('rbac:create'));
const canUpdate = computed(() => authStore.hasPermission('rbac:update'));
const canDelete = computed(() => authStore.hasPermission('rbac:delete'));

const { data, isLoading } = useRolesQuery();
const { mutate: deleteRole, isPending: isDeleting } = useDeleteRoleMutation();
const roles = computed<Role[]>(() => data.value?.data ?? []);

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('system.roles.index.confirmDelete') }, () => deleteRole(id));
};

const roleTypeLabel = (roleType: string | null | undefined): string => {
  const key = `system.roles.type.${roleType?.toLowerCase() ?? ''}`;
  return te(key) ? t(key) : roleType ?? '-';
};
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('system.common.no') }}</TableHead>
              <TableHead>{{ t('system.roles.columns.name') }}</TableHead>
              <TableHead>{{ t('system.roles.columns.type') }}</TableHead>
              <TableHead v-if="authStore.isSuperAdmin">{{ t('system.roles.columns.school') }}</TableHead>
              <TableHead>{{ t('system.roles.columns.description') }}</TableHead>
              <TableHead>{{ t('system.common.action') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="roles.length">
              <TableRow v-for="(row, idx) in roles" :key="row.id">
                <TableCell class="text-center">{{ idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-bold text-navy-internity">{{ row.name }}</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="getRoleTypeVariant(row.role_type)" class="px-2.5 py-1">
                    {{ roleTypeLabel(row.role_type) }}
                  </Badge>
                </TableCell>
                <TableCell v-if="authStore.isSuperAdmin">
                  <span v-if="row.school?.name" class="text-sm font-medium text-navy-internity">{{ row.school.name }}</span>
                  <Badge v-else variant="neutralSoft">{{ t('system.roles.scopeGlobal') }}</Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-500">{{ row.description || '-' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate && canSyncRole(row)"
                      variant="outline"
                      size="icon"
                      :title="t('system.roles.managePermissions')"
                      @click="router.push({ name: 'system.roles.permissions', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete && canDeleteRole(row)"
                      variant="destructive"
                      size="icon"
                      :title="t('system.roles.delete')"
                      :disabled="isDeleting"
                      @click="handleDelete(row.id)"
                    >
                      <Trash2 class="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            </template>
            <TableEmpty v-else-if="!isLoading" />
          </TableBody>
        </Table>
      </div>
    </div>
  </div>
</template>
