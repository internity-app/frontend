<script setup lang="ts">
import { h, ref, computed, toRef, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useSupervisorsQuery } from '@/hooks/School/Supervisors/supervisor.queries';
import { useDeleteSupervisorMutation } from '@/hooks/School/Supervisors/supervisor.mutations';
import ImportSupervisorModal from './_components/ImportSupervisorModal.vue';
import { UsersRound, Plus, Edit, Trash2, FileUp } from '@lucide/vue';
import { confirmThen } from '@/lib/confirm';
import type { ColumnDef } from '@tanstack/vue-table';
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

const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);

watch(debouncedSearch, resetPage);

const queryFilters = computed<SupervisorFilters>(() => {
  const f: SupervisorFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  return f;
});

const { data, isLoading } = useSupervisorsQuery(queryFilters);
const { mutate: deleteSupervisor, isPending: isDeleting } = useDeleteSupervisorMutation();

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '');
});

const handleResetFilters = () => {
  filters.value = { search: '' };
  resetPagination();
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
      return h(Badge, { variant: isActive ? 'default' : 'secondary' }, () => (isActive ? t('schoolPeople.shared.active') : t('schoolPeople.shared.inactive')));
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
          <Button v-if="canCreate" variant="teal" @click="router.push({ name: 'school.supervisors.create' })">
            <Plus class="w-4 h-4 " /> {{ t('schoolPeople.supervisors.index.add') }}
          </Button>
          <Button v-if="canCreate" variant="navyOutline" @click="showImportModal = true">
            <FileUp class="w-4 h-4 " /> {{ t('schoolPeople.supervisors.index.import') }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1 max-w-md">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolPeople.supervisors.index.searchPlaceholder')"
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
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />

    <ImportSupervisorModal v-if="canCreate" v-model:open="showImportModal" />
  </div>
</template>
