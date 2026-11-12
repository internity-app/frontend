<script setup lang="ts">
import { h, ref, computed, toRef, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { usePagination } from '@/composables/Common/usePagination';
import { bulkSelectColumn, useBulkSelection } from '@/composables/Common/useBulkSelection';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import BulkActionBar from '@/components/ui/BulkActionBar.vue';
import BulkResultDialog from '@/components/ui/BulkResultDialog.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useSupervisorsQuery } from '@/hooks/School/Supervisors/supervisor.queries';
import { useDeleteSupervisorMutation } from '@/hooks/School/Supervisors/supervisor.mutations';
import ImportSupervisorModal from './_components/ImportSupervisorModal.vue';
import AssignRolesDialog from './_components/AssignRolesDialog.vue';
import { UsersRound, Plus, Edit, Trash2, Upload, ShieldCheck } from '@lucide/vue';
import { confirmThen } from '@/lib/confirm';
import type { ColumnDef } from '@tanstack/vue-table';
import type { BulkResult } from '@/types/api';
import type { Supervisor, SupervisorFilters } from '@/types/School/Supervisors/supervisor';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('school-users:create'));
const canUpdate = computed(() => authStore.hasPermission('school-users:update'));
const canDelete = computed(() => authStore.hasPermission('school-users:delete'));
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();
const showImportModal = ref(false);

const filters = ref<SupervisorFilters>({
  search: ''
});

const filterRole = ref<'all' | 'with' | 'without'>('all');

const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);

watch(debouncedSearch, resetPage);

const queryFilters = computed<SupervisorFilters>(() => {
  const f: SupervisorFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterRole.value !== 'all') f.has_role = filterRole.value === 'with';
  return f;
});

const { data, isLoading } = useSupervisorsQuery(queryFilters);
const { mutate: deleteSupervisor, isPending: isDeleting } = useDeleteSupervisorMutation();

const supervisors = computed<Supervisor[]>(() => data.value?.data?.data ?? []);
const selection = useBulkSelection();
const { selectedIds } = selection;
const showAssignRoles = ref(false);
const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

watch(queryFilters, selection.clear);

const handleAssigned = (result: BulkResult) => {
  selection.clear();
  if (result.skipped.length > 0) {
    bulkResult.value = result;
    showResult.value = true;
  }
};

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') || filterRole.value !== 'all';
});

const handleResetFilters = () => {
  filters.value = { search: '' };
  filterRole.value = 'all';
  resetPagination();
};

const handleRoleChange = (value: unknown) => {
  filterRole.value = value === 'with' || value === 'without' ? value : 'all';
  resetPage();
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.supervisors.edit', params: { id } });
};

const handleDelete = (id: number) => {
  confirmThen({
    title: t('schoolPeople.supervisors.index.deleteConfirm.title'),
    message: t('schoolPeople.supervisors.index.deleteConfirm.message')
  }, () => deleteSupervisor(id));
};

const columns = computed<ColumnDef<Supervisor>[]>(() => [
  ...(canUpdate.value ? [bulkSelectColumn<Supervisor>({
    selection,
    rows: () => supervisors.value,
    title: t('schoolPeople.supervisors.index.selectAll'),
    getId: (supervisor) => supervisor.user_id
  })] : []),
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPeople.shared.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'employee_number',
    header: t('schoolPeople.shared.nip'),
    cell: ({ row }) => h('span', { class: 'font-semibold text-slate-700' }, row.original.employee_number)
  },
  {
    id: 'full_name',
    header: t('schoolPeople.supervisors.index.columns.name'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.email || '-')
    ])
  },
  {
    id: 'phone',
    header: t('schoolPeople.shared.phone'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.phone_number || '-')
  },
  {
    accessorKey: 'is_active',
    header: t('schoolPeople.supervisors.index.columns.accountStatus'),
    cell: ({ row }) => {
      const isActive = row.original.is_active;
      return h(Badge, { variant: isActive ? 'success' : 'destructive' }, () => (isActive ? t('schoolPeople.shared.active') : t('schoolPeople.shared.inactive')));
    }
  },
  {
    id: 'actions',
    header: t('schoolPeople.shared.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPeople.shared.edit'),
          onClick: () => handleEdit(row.original.id)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolPeople.shared.delete'),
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
      :title="t('schoolPeople.supervisors.index.title')"
      :subtitle="t('schoolPeople.supervisors.index.subtitle')"
      :icon="UsersRound"
    >
      <template #action>
        <div class="flex flex-wrap gap-2">
          <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.supervisors.create' })">
            <Plus class="w-4 h-4 " /> {{ t('schoolPeople.supervisors.index.add') }}
          </Button>
          <Button v-if="canCreate" variant="gradientNavy" @click="showImportModal = true">
            <Upload class="w-4 h-4 " /> {{ t('schoolPeople.supervisors.index.import') }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <BulkActionBar v-if="canUpdate" :count="selectedIds.length" :limit-reached="selection.limitReached.value" @clear="selection.clear">
      <Button variant="navy" @click="showAssignRoles = true">
        <ShieldCheck class="w-4 h-4" /> {{ t('schoolPeople.supervisors.index.assignRoles') }}
      </Button>
    </BulkActionBar>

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
    >
      <template #toolbar>
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolPeople.supervisors.index.searchPlaceholder')"
          />
          <Select :model-value="filterRole" @update:model-value="handleRoleChange">
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPeople.supervisors.index.rolePlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.supervisors.index.allRoles') }}</SelectItem>
              <SelectItem value="with">{{ t('schoolPeople.supervisors.index.withRole') }}</SelectItem>
              <SelectItem value="without">{{ t('schoolPeople.supervisors.index.withoutRole') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </template>
    </BaseTable>

    <ImportSupervisorModal v-if="canCreate" v-model:open="showImportModal" />
    <AssignRolesDialog v-if="canUpdate" v-model:open="showAssignRoles" :user-ids="selectedIds" @assigned="handleAssigned" />
    <BulkResultDialog
      v-model:open="showResult"
      :title="t('schoolPeople.supervisors.assignRoles.resultTitle')"
      entity="user"
      :result="bulkResult"
    />
  </div>
</template>
