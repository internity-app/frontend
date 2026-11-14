<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { confirmThen } from '@/lib/confirm';
import { getRoleTypeVariant } from '@/lib/display';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { useSupervisorsQuery } from '@/hooks/Company/Supervisors/supervisor.queries';
import { useDeleteSupervisorMutation } from '@/hooks/Company/Supervisors/supervisor.mutations';
import { UserCog, Plus, Edit, Trash2 } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Supervisor, SupervisorFilters } from '@/types/Company/Supervisors/supervisor';
import type { CompanyFilters } from '@/types/School/Companies/company';

const router = useRouter();
const authStore = useAuthStore();
const { t } = useI18n();

const canCreate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('company-staffs:create'));
const canUpdate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('company-staffs:update'));
const canDelete = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('company-staffs:delete'));

const showCompanyFilter = computed(() => !authStore.isCompanyUser && authStore.hasPermission('companies:read'));
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const { data: companiesData, isFetching: isFetchingCompanies } = showCompanyFilter.value ? useCompanyOptionsQuery(companyFilters) : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, resetPage);
const companyId = ref<number | undefined>(undefined);

const queryFilters = computed<SupervisorFilters>(() => {
  const f: SupervisorFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (companyId.value) f.company_id = companyId.value;
  return f;
});

const { data, isLoading } = useSupervisorsQuery(queryFilters);
const { mutate: deleteSupervisor, isPending: isDeleting } = useDeleteSupervisorMutation();

const hasActiveFilters = computed(() => search.value.trim() !== '' || companyId.value !== undefined);

const handleResetFilters = () => {
  search.value = '';
  companyId.value = undefined;
  resetPage();
};

const handleCompanyChange = (value: unknown) => {
  companyId.value = value === null ? undefined : Number(value);
  resetPage();
};

const handleDelete = (supervisor: Supervisor) => {
  confirmThen({
    title: t('companyAdmin.supervisors.index.deleteTitle'),
    message: t('companyAdmin.supervisors.index.deleteMessage', { name: supervisor.full_name ?? t('companyAdmin.supervisors.index.fallbackName') })
  }, () => deleteSupervisor(supervisor.id));
};

const columns = computed<ColumnDef<Supervisor>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyAdmin.supervisors.index.columns.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'name',
    header: t('companyAdmin.supervisors.index.columns.staff'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.position || '-'),
      showCompanyFilter.value && row.original.company
        ? h('span', { class: 'text-xs text-slate-400 line-clamp-1' }, row.original.company.name)
        : null,
    ])
  },
  {
    id: 'contact',
    header: t('companyAdmin.supervisors.index.columns.contact'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm text-slate-700' }, row.original.email || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.phone_number || '-'),
      h('span', { class: 'text-xs text-slate-400' }, row.original.username ? `@${row.original.username}` : ''),
    ])
  },
  {
    id: 'branches',
    header: t('companyAdmin.supervisors.index.columns.branches'),
    cell: ({ row }) => h('div', { class: 'flex flex-wrap gap-1' },
      row.original.company_branches.length
        ? row.original.company_branches.map((b) => h(Badge, { key: b.id, variant: 'secondary' }, () => b.name))
        : [h('span', { class: 'text-sm text-slate-500' }, '-')]
    )
  },
  {
    id: 'role',
    header: t('companyAdmin.supervisors.index.columns.role'),
    cell: ({ row }) => row.original.role
      ? h(Badge, { variant: getRoleTypeVariant('company'), class: 'px-2.5 py-1' }, () => row.original.role?.name)
      : h('span', { class: 'text-sm text-slate-400' }, '-')
  },
  {
    id: 'is_active',
    header: t('companyAdmin.supervisors.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => row.original.is_active ? t('companyAdmin.supervisors.index.active') : t('companyAdmin.supervisors.index.inactive'))
  },
  {
    id: 'actions',
    header: t('companyAdmin.supervisors.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyAdmin.supervisors.index.edit'),
        onClick: () => router.push({ name: 'company.supervisors.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
      canDelete.value && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: t('common.actions.delete'),
        disabled: isDeleting.value,
        onClick: () => handleDelete(row.original)
      }, () => h(Trash2, { class: 'w-4 h-4' }))
    ])
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyAdmin.supervisors.index.title')"
      :subtitle="t('companyAdmin.supervisors.index.subtitle')"
      :icon="UserCog"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.supervisors.create' })">
          <Plus class="w-4 h-4" /> {{ t('companyAdmin.supervisors.index.add') }}
        </Button>
      </template>
    </PageHeader>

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
          <Input v-model="search" :placeholder="t('companyAdmin.supervisors.index.searchPlaceholder')" @update:model-value="resetPage" />

          <AsyncSelect
            v-if="showCompanyFilter"
            v-model:search="companySearch"
            :model-value="companyId ?? null"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('companyAdmin.supervisors.form.company')"
            clearable
            @update:model-value="handleCompanyChange"
          />
        </FilterContainer>
      </template>
    </BaseTable>
  </div>
</template>
