<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRoute, useRouter } from 'vue-router';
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
import { useGeofencesQuery } from '@/hooks/Company/Geofences/geofence.queries';
import { useDeleteGeofenceMutation } from '@/hooks/Company/Geofences/geofence.mutations';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { MapPinned, Plus, Edit, Trash2, MapPin, ExternalLink } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Geofence, GeofenceFilters } from '@/types/Company/Geofences/geofence';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canWrite = computed(() => authStore.isCompanyUser || authStore.isSuperAdmin);
const canCreate = computed(() => canWrite.value && authStore.hasPermission('geofences:create'));
const canUpdate = computed(() => canWrite.value && authStore.hasPermission('geofences:update'));
const canDelete = computed(() => canWrite.value && authStore.hasPermission('geofences:delete'));

const presetBranch = Number(route.query.branch);

const pageIndex = ref(1);
const perPage = ref(10);
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, () => { pageIndex.value = 1; });
const branchId = ref<number | undefined>(Number.isFinite(presetBranch) && presetBranch > 0 ? presetBranch : undefined);

const queryFilters = computed<GeofenceFilters>(() => {
  const f: GeofenceFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (branchId.value) f.company_branch_id = branchId.value;
  return f;
});

const { data, isLoading } = useGeofencesQuery(queryFilters);
const { mutate: deleteGeofence, isPending: isDeleting } = useDeleteGeofenceMutation();

const canListBranches = computed(() => authStore.hasPermission('company-branches:read'));
const branchFilters = computed(() => ({ page: 1, per_page: 100 }));
const { data: branchesData } = useBranchesQuery(branchFilters, canListBranches);
const branchOptions = computed(() => branchesData.value?.data?.data ?? []);

const hasActiveFilters = computed(() => search.value.trim() !== '' || branchId.value !== undefined);

const handleResetFilters = () => {
  search.value = '';
  branchId.value = undefined;
  pageIndex.value = 1;
};

const handleBranchChange = (value: unknown) => {
  branchId.value = value === 'all' ? undefined : Number(value);
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const handleDelete = async (geofence: Geofence) => {
  const confirmed = await confirmDialog({
    title: t('companyOps.geofences.index.deleteTitle'),
    message: t('companyOps.geofences.index.deleteMessage', { name: geofence.name || `#${geofence.id}` })
  });
  if (confirmed) deleteGeofence(geofence.id);
};

const mapsUrl = (geofence: Geofence) => `https://www.google.com/maps?q=${geofence.latitude},${geofence.longitude}`;

const columns = computed<ColumnDef<Geofence>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyOps.shared.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'name',
    header: t('companyOps.geofences.columns.area'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.name || t('companyOps.geofences.index.unnamed'))
  },
  {
    id: 'branch',
    header: t('companyOps.shared.branch'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.company_branch?.name || '-')
  },
  {
    id: 'location',
    header: t('companyOps.geofences.columns.coordinates'),
    cell: ({ row }) => h('a', {
      href: mapsUrl(row.original),
      target: '_blank',
      rel: 'noopener noreferrer',
      class: 'flex items-center gap-1 text-xs text-teal-600 hover:underline'
    }, [h(MapPin, { class: 'w-3 h-3' }), `${Number(row.original.latitude).toFixed(5)}, ${Number(row.original.longitude).toFixed(5)}`, h(ExternalLink, { class: 'w-3 h-3' })])
  },
  {
    id: 'radius',
    header: t('companyOps.geofences.columns.radius'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, `${row.original.radius_meter} m`)
  },
  {
    id: 'status',
    header: t('companyOps.shared.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => row.original.is_active ? t('companyOps.shared.active') : t('companyOps.shared.inactive'))
  },
  {
    id: 'actions',
    header: t('companyOps.shared.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyOps.shared.edit'),
        onClick: () => router.push({ name: 'company.geofences.edit', params: { id: row.original.id } })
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
      :title="t('companyOps.geofences.index.title')"
      :subtitle="t('companyOps.geofences.index.subtitle')"
      :icon="MapPinned"
    >
      <template #action>
        <Button
          v-if="canCreate"
          variant="navy"
          @click="router.push({ name: 'company.geofences.create', query: branchId ? { branch: String(branchId) } : undefined })"
        >
          <Plus class="w-4 h-4 " /> {{ t('companyOps.geofences.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <Input v-model="search" :placeholder="t('companyOps.geofences.index.searchPlaceholder')" class="flex-1" @update:model-value="pageIndex = 1" />

        <div v-if="branchOptions.length > 0" class="w-full sm:w-64">
          <Select :model-value="branchId ? String(branchId) : 'all'" @update:model-value="handleBranchChange">
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.shared.branch')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyOps.shared.allBranches') }}</SelectItem>
              <SelectItem v-for="branch in branchOptions" :key="branch.id" :value="String(branch.id)">
                {{ branch.name }}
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
