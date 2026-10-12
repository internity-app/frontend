<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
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
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('company-branches:create'));
const canUpdate = computed(() => authStore.hasPermission('company-branches:update'));
const canDelete = computed(() => authStore.hasPermission('company-branches:delete'));
const canViewGeofences = computed(() => authStore.hasPermission('geofences:read'));

// Akun perusahaan otomatis dibatasi ke perusahaannya sendiri, jadi filter perusahaan hanya untuk akun lain
const showCompanyFilter = computed(() => !authStore.isCompanyUser);
const canListCompanies = computed(() => showCompanyFilter.value && authStore.hasPermission('companies:read'));
const { data: companiesData } = useCompanyOptionsQuery(canListCompanies);
const companyOptions = computed(() => companiesData.value?.data?.data ?? []);

const pageIndex = ref(1);
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
// Kembali ke halaman 1 saat kata kunci berubah agar tidak tertinggal di halaman yang sudah tidak ada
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
    title: 'Hapus Cabang',
    message: `Hapus cabang ${branch.name}? Cabang yang masih memiliki geofence, jadwal kerja, atau penempatan tidak dapat dihapus.`
  });
  if (confirmed) deleteBranch(branch.id);
};

const mapsUrl = (branch: Branch) => `https://www.google.com/maps?q=${branch.latitude},${branch.longitude}`;

const columns: ColumnDef<Branch>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'name',
    header: 'Cabang',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.name),
      showCompanyFilter.value && row.original.company
        ? h('span', { class: 'text-xs text-slate-500' }, row.original.company.name)
        : null
    ])
  },
  {
    id: 'address',
    header: 'Alamat',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600 line-clamp-2' }, row.original.address || '-')
  },
  {
    id: 'location',
    header: 'Lokasi',
    cell: ({ row }) => {
      const branch = row.original;
      if (branch.latitude === null || branch.longitude === null) {
        return h('span', { class: 'text-sm text-slate-400' }, 'Belum diatur');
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
    header: 'Radius',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.geofence_radius ? `${row.original.geofence_radius} m` : '-')
  },
  {
    id: 'holiday_policy',
    header: 'Kebijakan Libur',
    cell: ({ row }) => {
      const option = HOLIDAY_POLICY_OPTIONS.find(o => o.value === row.original.holiday_policy);
      return option ? h(Badge, { variant: 'outline' }, () => option.label) : h('span', { class: 'text-sm text-slate-400' }, '-');
    }
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canViewGeofences.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: 'Lihat Geofence Cabang',
        onClick: () => router.push({ name: 'company.geofences', query: { branch: String(row.original.id) } })
      }, () => h(MapPin, { class: 'w-4 h-4 text-teal-600' })),
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: 'Edit',
        onClick: () => router.push({ name: 'company.branches.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4' })),
      canDelete.value && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: 'Hapus',
        disabled: isDeleting.value,
        onClick: () => handleDelete(row.original)
      }, () => h(Trash2, { class: 'w-4 h-4' }))
    ])
  }
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Cabang Perusahaan"
      subtitle="Kelola cabang perusahaan, lokasi, radius geofence, dan kebijakan hari libur."
      :icon="Store"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.branches.create' })">
          <Plus class="w-4 h-4 " /> Tambah Cabang
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <Input v-model="search" placeholder="Cari nama cabang, alamat, atau perusahaan..." class="flex-1" @update:model-value="pageIndex = 1" />

        <div v-if="showCompanyFilter && companyOptions.length > 0" class="w-full sm:w-64">
          <Select :model-value="companyId ? String(companyId) : 'all'" @update:model-value="handleCompanyChange">
            <SelectTrigger class="w-full"><SelectValue placeholder="Perusahaan" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Perusahaan</SelectItem>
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
