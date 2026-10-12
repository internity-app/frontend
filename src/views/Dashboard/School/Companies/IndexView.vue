<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { confirmDialog } from '@/lib/confirm';

import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRouter } from 'vue-router';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import { Plus, Search, Edit2, Trash2, UploadCloud, Eye, MailPlus, Globe, Mail } from 'lucide-vue-next';
import ImportCompanyModal from './_components/ImportCompanyModal.vue';

import { useSchoolCompaniesQuery } from '@/hooks/School/Companies/company.queries';
import { useDeleteCompanyMutation } from '@/hooks/School/Companies/company.mutations';
import type { ColumnDef } from '@tanstack/vue-table';
import { Badge } from '@/components/ui/badge';
import { PARTNERSHIP_STATUS_BADGE, type PartnershipStatus } from '@/types/School/Companies/company';
import type { Company } from '@/types/School/Companies/company';

// MoU yang berakhir dalam rentang ini ditandai "segera berakhir"
const MOU_EXPIRING_DAYS = 30;

// State
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('companies:create'));
const canUpdate = computed(() => authStore.hasPermission('companies:update'));
// CompanyService::deleteCompany menolak perusahaan yang masih punya kemitraan; daftar akun sekolah
// hanya berisi mitranya sendiri, sehingga hapus hanya bermakna untuk akun tanpa sekolah (super admin).
const canDelete = computed(() => authStore.hasPermission('companies:delete') && !authStore.user?.school_id);
const canConnect = computed(() => canCreate.value || canUpdate.value);
const isImportModalOpen = ref(false);

// Pagination & Filters (backend CompanyController::index menerima search & partnership_status)
const currentPage = ref(1);
const perPage = ref(10);
const search = ref('');
const filterStatus = ref<PartnershipStatus | 'all'>('all');

const debouncedSearch = useDebounce(search, 400);

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: currentPage.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterStatus.value !== 'all') f.partnership_status = filterStatus.value;
  return f;
});

const hasActiveFilters = computed(() => search.value.trim() !== '' || filterStatus.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  filterStatus.value = 'all';
  currentPage.value = 1;
};

const handleStatusChange = (value: unknown) => {
  filterStatus.value = value as PartnershipStatus | 'all';
  currentPage.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  currentPage.value = 1;
};

// Queries & Mutations
const { data, isLoading } = useSchoolCompaniesQuery(queryFilters);
const deleteMutation = useDeleteCompanyMutation();

// Actions
const openCreate = () => {
  router.push({ name: 'school.companies.create' });
};

const openEdit = (item: Company) => {
  router.push({ name: 'school.companies.edit', params: { id: item.id } });
};

const handleDelete = async (item: Company) => {
  if (await confirmDialog({ title: 'Hapus Perusahaan', message: `Yakin ingin menghapus ${item.name}?` })) {
    deleteMutation.mutate(item.id);
  }
};

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

const daysUntil = (value: string | null) => {
  if (!value) return null;
  return Math.ceil((new Date(value).getTime() - Date.now()) / 86400000);
};

const normalizeUrl = (website: string) => (website.startsWith('http') ? website : `https://${website}`);

// Columns
const columns: ColumnDef<Company>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (currentPage.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'name',
    header: 'Perusahaan',
    cell: ({ row }) => {
      const company = row.original;
      return h('div', { class: 'flex flex-col gap-0.5' }, [
        h('span', { class: 'font-bold text-navy-internity' }, company.name),
        company.email
          ? h('span', { class: 'flex items-center gap-1 text-xs text-slate-500' }, [h(Mail, { class: 'w-3 h-3' }), company.email])
          : null,
        company.website
          ? h('a', {
              href: normalizeUrl(company.website),
              target: '_blank',
              rel: 'noopener noreferrer',
              class: 'flex items-center gap-1 text-xs text-teal-600 hover:underline'
            }, [h(Globe, { class: 'w-3 h-3' }), company.website])
          : null
      ]);
    }
  },
  {
    accessorKey: 'partnership_status',
    header: 'Kemitraan',
    cell: ({ row }) => {
      const status = row.original.partnership_status;
      const badge = status ? PARTNERSHIP_STATUS_BADGE[status] : null;
      const daysLeft = daysUntil(row.original.mou_ends_at);
      const expiringSoon = status === 'Active' && daysLeft !== null && daysLeft >= 0 && daysLeft <= MOU_EXPIRING_DAYS;

      return h('div', { class: 'flex flex-col items-start gap-1' }, [
        h(Badge, { variant: badge?.variant ?? 'outline' }, () => badge?.label ?? 'Belum Bermitra'),
        expiringSoon ? h(Badge, { variant: 'warning' }, () => `MoU berakhir ${daysLeft} hari lagi`) : null
      ]);
    }
  },
  {
    id: 'mou',
    header: 'MoU',
    cell: ({ row }) => {
      const company = row.original;
      if (!company.mou_number && !company.mou_starts_at && !company.mou_ends_at) {
        return h('span', { class: 'text-sm text-slate-400' }, '-');
      }
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-sm font-medium text-slate-700' }, company.mou_number || '-'),
        h('span', { class: 'text-xs text-slate-500' }, `${formatDate(company.mou_starts_at)} - ${formatDate(company.mou_ends_at)}`)
      ]);
    }
  },
  {
    id: 'quota',
    header: 'Kuota Siswa',
    cell: ({ row }) => {
      const { student_quota: quota, active_placements_count: used } = row.original;
      // Backend menyimpan 0 bila kuota dikosongkan saat menghubungkan mitra
      if (quota === null || quota === 0) {
        return h('div', { class: 'flex flex-col' }, [
          h('span', { class: 'text-sm text-slate-600' }, `${used} siswa aktif`),
          h('span', { class: 'text-xs text-slate-400' }, 'Kuota belum diatur')
        ]);
      }

      const percent = quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : 0;
      const isFull = quota > 0 && used >= quota;
      const barColor = isFull ? 'bg-red-500' : percent >= 75 ? 'bg-amber-500' : 'bg-teal-internity';

      return h('div', { class: 'flex flex-col gap-1' }, [
        h('div', { class: 'flex items-center gap-2' }, [
          h('span', { class: 'text-sm font-semibold text-slate-700' }, `${used} / ${quota}`),
          isFull ? h(Badge, { variant: 'destructive' }, () => 'Penuh') : null
        ]),
        h('div', { class: 'h-1.5 w-24 overflow-hidden rounded-full bg-slate-100' }, [
          h('div', { class: `h-full rounded-full ${barColor}`, style: { width: `${percent}%` } })
        ])
      ]);
    }
  },
  {
    accessorKey: 'created_at',
    header: 'Ditambahkan',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, formatDate(row.original.created_at))
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h('div', { class: 'flex items-center gap-2' }, [
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Detail Perusahaan',
          onClick: () => router.push({ name: 'school.companies.detail', params: { id: row.original.id } })
        }, () => h(Eye, { class: 'w-4 h-4' })),
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Edit Perusahaan',
          onClick: () => openEdit(row.original)
        }, () => h(Edit2, { class: 'w-4 h-4' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: 'Hapus Perusahaan',
          onClick: () => handleDelete(row.original)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader title="Perusahaan Kemitraan" subtitle="Kelola data perusahaan mitra dan status kemitraan sekolah.">
      <template #action>
        <Button variant="outline" @click="$router.push({ name: 'school.companies.invitations' })">
          <MailPlus class="w-4 h-4" />
          Undangan Mitra
        </Button>
        <Button v-if="canCreate" variant="outline" @click="isImportModalOpen = true">
          <UploadCloud class="w-4 h-4" />
          Import Excel
        </Button>
        <Button v-if="canConnect" variant="outline" @click="$router.push({ name: 'school.companies.connect' })">
          <Search class="w-4 h-4" />
          Cari dari Direktori
        </Button>
        <Button v-if="canCreate" variant="navy" @click="openCreate">
          <Plus class="w-4 h-4" />
          Tambah Perusahaan
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <Input v-model="search" placeholder="Cari nama perusahaan..." class="flex-1" @update:model-value="currentPage = 1" />
        <div class="w-full sm:w-56">
          <Select :model-value="filterStatus" @update:model-value="handleStatusChange">
            <SelectTrigger class="w-full">
              <SelectValue placeholder="Status Kemitraan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem v-for="(badge, status) in PARTNERSHIP_STATUS_BADGE" :key="status" :value="status">
                {{ badge.label }}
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
      :page-index="currentPage"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="perPage"
      :can-previous-page="currentPage > 1"
      :can-next-page="currentPage < (data?.data?.meta?.last_page || 1)"
      @update:page-index="(val: number) => currentPage = val"
      @update:per-page="handlePerPageChange"
    />

    <ImportCompanyModal v-model:open="isImportModalOpen" />
  </div>
</template>
