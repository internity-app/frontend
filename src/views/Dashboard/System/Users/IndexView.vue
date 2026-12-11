<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { getRoleTypeVariant } from '@/lib/display';
import { usePagination } from '@/composables/Common/usePagination';
import { useBulkSelection } from '@/composables/Common/useBulkSelection';
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import BulkActionBar from '@/components/shared/BulkActionBar.vue';
import BulkResultDialog from '@/components/shared/BulkResultDialog.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useUsersQuery, useUserFilterOptionsQuery } from '@/hooks/System/Users/user.queries';
import { useBulkUnsuspendUsersMutation, useDeleteUserMutation, useUnsuspendUserMutation } from '@/hooks/System/Users/user.mutations';
import { Users, Plus, Edit, Trash2, Ban, CheckCircle } from '@lucide/vue';
import type { BulkResult } from '@/types/api';
import type { User, UserFilters } from '@/types/System/Users/user';
import SuspendUserDialog from './_components/SuspendUserDialog.vue';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const canCreate = computed(() => ['school-users:create', 'rbac:create'].some(authStore.hasPermission));
const canUpdate = computed(() => ['school-users:update', 'rbac:create', 'rbac:update'].some(authStore.hasPermission));
const canDelete = computed(() => ['school-users:delete', 'rbac:delete'].some(authStore.hasPermission));
const canSuspend = computed(() => ['school-users:update', 'rbac:update'].some(authStore.hasPermission));
const isUnrestrictedUserManager = computed(() => authStore.hasPermission('rbac:create'));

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
const assignableRoleIds = computed(() => new Set((filterOptions.value?.data?.roles ?? []).map((r) => r.id)));

const isMutableUser = (user: User) => {
  if (authStore.user?.role_type !== 'admin' && (user.role_type === 'company' || user.role_type === 'admin')) return false;
  if (isUnrestrictedUserManager.value || user.id === authStore.user?.id) return true;
  if (user.role_ids.length === 0) return true;
  return user.role_ids.every((id) => assignableRoleIds.value.has(id));
};
const isSelectableUser = (user: User) => user.id !== authStore.user?.id && isMutableUser(user);

const { data, isLoading } = useUsersQuery(queryFilters);
const { mutate: deleteUser, isPending: isDeleting } = useDeleteUserMutation();
const { mutate: unsuspendUser, isPending: isUnsuspending } = useUnsuspendUserMutation();
const { mutate: bulkUnsuspend, isPending: isBulkUnsuspending } = useBulkUnsuspendUsersMutation();

const users = computed<User[]>(() => data.value?.data?.data ?? []);
const selection = useBulkSelection();
const { selectedIds } = selection;
const selectableUserIds = computed(() => users.value.filter(isSelectableUser).map((u) => u.id));
const allUsersSelected = computed(() => selectableUserIds.value.length > 0 && selectableUserIds.value.every(selection.isSelected));
const someUsersSelected = computed(() => !allUsersSelected.value && selectableUserIds.value.some(selection.isSelected));
const selectedUsers = computed(() => users.value.filter((user) => selectedIds.value.includes(user.id)));
const canBulkSuspend = computed(() => selectedUsers.value.every((user) => !user.is_suspended));
const canBulkUnsuspend = computed(() => selectedUsers.value.every((user) => user.is_suspended));
const isBulkSuspend = ref(false);
const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

watch(queryFilters, selection.clear);

const showResultIfSkipped = (result: BulkResult | null) => {
  selection.clear();
  if (result && result.skipped.length > 0) {
    bulkResult.value = result;
    showResult.value = true;
  }
};

const openBulkSuspend = () => {
  isBulkSuspend.value = true;
  showSuspendDialog.value = true;
};

const handleBulkUnsuspend = () => {
  confirmThen(
    { title: t('system.users.index.unsuspendTitle'), message: t('system.users.index.bulkUnsuspendMessage', { count: selectedIds.value.length }), confirmText: t('system.users.index.unsuspendTitle'), variant: 'navy' },
    () => bulkUnsuspend({ user_ids: selectedIds.value }, { onSuccess: (res) => showResultIfSkipped(res.data) })
  );
};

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
  isBulkSuspend.value = false;
  showSuspendDialog.value = true;
};

const handleUnsuspend = (user: User) => {
  confirmThen({ title: t('system.users.index.unsuspendTitle'), message: t('system.users.index.unsuspendMessage', { name: user.full_name }), confirmText: t('system.users.index.unsuspendTitle'), variant: 'navy' }, () => unsuspendUser(user.id));
};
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

    <BulkActionBar v-if="canSuspend" :count="selectedIds.length" :limit-reached="selection.limitReached.value" @clear="selection.clear">
      <Button variant="destructive" :disabled="!canBulkSuspend" :title="canBulkSuspend ? undefined : t('system.users.index.bulkSuspendBlocked')" @click="openBulkSuspend">
        <Ban class="w-4 h-4" /> {{ t('system.users.index.suspendSelected') }}
      </Button>
      <Button variant="navy" :disabled="isBulkUnsuspending || !canBulkUnsuspend" :title="canBulkUnsuspend ? undefined : t('system.users.index.bulkUnsuspendBlocked')" @click="handleBulkUnsuspend">
        <CheckCircle class="w-4 h-4" /> {{ t('system.users.index.unsuspendSelected') }}
      </Button>
    </BulkActionBar>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="filters.search"
            :placeholder="t('system.users.index.searchPlaceholder')"
          />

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
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead v-if="canSuspend" class="w-10 text-center">
                <input
                  type="checkbox"
                  class="size-4 cursor-pointer rounded border-slate-300 text-teal-internity focus:ring-teal-internity disabled:cursor-not-allowed disabled:opacity-40"
                  :checked="allUsersSelected"
                  :indeterminate="someUsersSelected"
                  :disabled="selectableUserIds.length === 0"
                  :title="t('system.users.index.selectAll')"
                  @change="selection.toggleAll(selectableUserIds)"
                />
              </TableHead>
              <TableHead class="text-center">{{ t('system.common.no') }}</TableHead>
              <TableHead>{{ t('system.users.columns.name') }}</TableHead>
              <TableHead>{{ t('system.users.columns.email') }}</TableHead>
              <TableHead>{{ t('system.users.columns.roles') }}</TableHead>
              <TableHead>{{ t('system.users.columns.status') }}</TableHead>
              <TableHead>{{ t('system.common.action') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="users.length">
              <TableRow v-for="(row, idx) in users" :key="row.id">
                <TableCell v-if="canSuspend" class="text-center">
                  <input
                    v-if="isSelectableUser(row)"
                    type="checkbox"
                    class="size-4 cursor-pointer rounded border-slate-300 text-teal-internity focus:ring-teal-internity disabled:cursor-not-allowed disabled:opacity-40"
                    :checked="selection.isSelected(row.id)"
                    :disabled="!selection.canSelect(row.id)"
                    @change="selection.toggle(row.id)"
                  />
                </TableCell>
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.full_name }}</span>
                    <span class="text-xs text-slate-500">{{ row.username }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ row.email }}</span>
                </TableCell>
                <TableCell>
                  <span v-if="row.roles.length === 0" class="text-xs italic text-slate-400">-</span>
                  <div v-else class="flex flex-wrap gap-1">
                    <Badge
                      v-for="name in row.roles"
                      :key="name"
                      :variant="getRoleTypeVariant(row.role_type)"
                      class="px-2.5 py-1"
                    >
                      {{ name }}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <div v-if="row.is_suspended" class="flex flex-col gap-1">
                    <Badge variant="destructive" class="w-fit">{{ t('system.users.status.suspended') }}</Badge>
                    <span
                      v-if="row.suspension_reason"
                      class="line-clamp-2 text-xs text-slate-500"
                      :title="row.suspension_reason"
                    >
                      {{ row.suspension_reason }}
                    </span>
                  </div>
                  <Badge v-else :variant="row.is_active ? 'success' : 'destructive'">
                    {{ row.is_active ? t('system.users.status.active') : t('system.users.status.inactive') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <template v-if="canSuspend && isSelectableUser(row)">
                      <Button
                        v-if="row.is_suspended"
                        variant="outline"
                        size="icon"
                        :title="t('system.users.actions.unsuspend')"
                        :disabled="isUnsuspending"
                        @click="handleUnsuspend(row)"
                      >
                        <CheckCircle class="w-4 h-4 text-teal-internity" />
                      </Button>
                      <Button
                        v-else
                        variant="destructive"
                        size="icon"
                        :title="t('system.users.actions.suspend')"
                        @click="openSuspendDialog(row)"
                      >
                        <Ban class="w-4 h-4" />
                      </Button>
                    </template>
                    <Button
                      v-if="canUpdate && isMutableUser(row)"
                      variant="outline"
                      size="icon"
                      :title="t('system.users.actions.edit')"
                      @click="router.push({ name: 'system.users.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete && row.id !== authStore.user?.id && isMutableUser(row)"
                      variant="destructive"
                      size="icon"
                      :title="t('system.users.actions.delete')"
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

      <TablePagination
        :page-index="pageIndex"
        :page-count="data?.data?.meta?.last_page || 1"
        :total-data="data?.data?.meta?.total"
        :per-page="perPage"
        :is-loading="isLoading"
        :can-previous-page="pageIndex > 1"
        :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
        @update:page-index="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>

    <SuspendUserDialog
      v-model:open="showSuspendDialog"
      :user="suspendTarget"
      :bulk-ids="isBulkSuspend ? selectedIds : []"
      @done="showResultIfSkipped"
    />
    <BulkResultDialog
      v-model:open="showResult"
      :title="t('system.users.index.bulkResultTitle')"
      :result="bulkResult"
    />
  </div>
</template>
