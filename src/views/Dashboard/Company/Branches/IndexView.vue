<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { confirmDialog } from '@/lib/confirm';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useBranchesQuery, useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { useDeleteBranchMutation } from '@/hooks/Company/Branches/branch.mutations';
import { Store, Plus, Edit, Trash2, MapPin, ExternalLink } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import { HOLIDAY_POLICY_OPTIONS, type Branch, type BranchFilters } from '@/types/Company/Branches/branch';

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('company-branches:create'));
const canManageOwned = computed(() => authStore.isCompanyUser || authStore.isSuperAdmin);
const canUpdate = computed(() => canManageOwned.value && authStore.hasPermission('company-branches:update'));
const canDelete = computed(() => canManageOwned.value && authStore.hasPermission('company-branches:delete'));
const canViewGeofences = computed(() => authStore.hasPermission('geofences:read'));

const showCompanyFilter = computed(() => !authStore.isCompanyUser);
const canListCompanies = computed(() => showCompanyFilter.value && authStore.hasPermission('companies:read'));
const { data: companiesData } = useCompanyOptionsQuery(canListCompanies);
const companyOptions = computed(() => companiesData.value?.data?.data ?? []);

const pageIndex = ref(1);
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, () => { pageIndex.value = 1; });
const companyId = ref<number | undefined>(undefined);
const perPage = ref(10);

const queryFilters = computed<BranchFilters>(() => {
  const f: BranchFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (companyId.value) f.company_id = companyId.value;
  return f;
});

const { data, isLoading } = useBranchesQuery(queryFilters);
const { mutate: deleteBranch, isPending: isDeleting } = useDeleteBranchMutation();

const hasActiveFilters = computed(() => search.value.trim() !== '' || companyId.value !== undefined);

const handleResetFilters = () => {
  search.value = '';
  companyId.value = undefined;
  pageIndex.value = 1;
};

const handleCompanyChange = (value: unknown) => {
  companyId.value = value === 'all' ? undefined : Number(value);
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const handleDelete = async (branch: Branch) => {
  const confirmed = await confirmDialog({
    title: t('companyOps.branches.index.deleteTitle'),
    message: t('companyOps.branches.index.deleteMessage', { name: branch.name })
  });
  if (confirmed) deleteBranch(branch.id);
};

const mapsUrl = (branch: Branch) => `https://www.google.com/maps?q=${branch.latitude},${branch.longitude}`;

const columns = computed<ColumnDef<Branch>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyOps.shared.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'name',
    header: t('companyOps.shared.branch'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.name),
      showCompanyFilter.value && row.original.company
        ? h('span', { class: 'text-xs text-slate-500' }, row.original.company.name)
        : null
    ])
  },
  {
    id: 'address',
    header: t('companyOps.branches.columns.address'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600 line-clamp-2' }, row.original.address || '-')
  },
  {
    id: 'location',
    header: t('companyOps.branches.columns.location'),
    cell: ({ row }) => {
      const branch = row.original;
      if (branch.latitude === null || branch.longitude === null) {
        return h('span', { class: 'text-sm text-slate-400' }, t('companyOps.branches.index.notSet'));
      }
      return h('a', {
        href: mapsUrl(branch),
        target: '_blank',
        rel: 'noopener noreferrer',
        class: 'flex items-center gap-1 text-xs text-teal-600 hover:underline'
      }, [h(MapPin, { class: 'w-3 h-3' }), `${Number(branch.latitude).toFixed(5)}, ${Number(branch.longitude).toFixed(5)}`, h(ExternalLink, { class: 'w-3 h-3' })]);
    }
  },
  {
    id: 'radius',
    header: t('companyOps.branches.columns.radius'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.geofence_radius ? `${row.original.geofence_radius} m` : '-')
  },
  {
    id: 'holiday_policy',
    header: t('companyOps.branches.columns.holidayPolicy'),
    cell: ({ row }) => {
      const option = HOLIDAY_POLICY_OPTIONS.find(o => o.value === row.original.holiday_policy);
      const labelKey = option ? `companyOps.branches.holidayPolicy.${option.value}.label` : '';
      return option ? h(Badge, { variant: 'outline' }, () => (te(labelKey) ? t(labelKey) : option.value)) : h('span', { class: 'text-sm text-slate-400' }, '-');
    }
  },
  {
    id: 'actions',
    header: t('companyOps.shared.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canViewGeofences.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyOps.branches.index.viewGeofences'),
        onClick: () => router.push({ name: 'company.geofences', query: { branch: String(row.original.id) } })
      }, () => h(MapPin, { class: 'w-4 h-4' })),
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyOps.shared.edit'),
        onClick: () => router.push({ name: 'company.branches.edit', params: { id: row.original.id } })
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
      :title="t('companyOps.branches.index.title')"
      :subtitle="t('companyOps.branches.index.subtitle')"
      :icon="Store"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.branches.create' })">
          <Plus class="w-4 h-4 " /> {{ t('companyOps.branches.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <Input v-model="search" :placeholder="t('companyOps.branches.index.searchPlaceholder')" class="flex-1" @update:model-value="pageIndex = 1" />

        <div v-if="showCompanyFilter && companyOptions.length > 0" class="w-full sm:w-64">
          <Select :model-value="companyId ? String(companyId) : 'all'" @update:model-value="handleCompanyChange">
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.shared.company')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyOps.shared.allCompanies') }}</SelectItem>
              <SelectItem v-for="company in companyOptions" :key="company.id" :value="String(company.id)">
                {{ company.name }}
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
      @update:page-index="(val: number) => pageIndex = val"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
