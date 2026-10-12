<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAppVersionsQuery } from '@/hooks/Platform/AppVersions/appVersion.queries';
import CheckVersionDialog from './_components/CheckVersionDialog.vue';
import { Rocket, Plus, Edit, FlaskConical, ExternalLink, Apple, Bot, Globe } from 'lucide-vue-next';
import type { Component } from 'vue';
import type { ColumnDef } from '@tanstack/vue-table';
import { APP_VERSION_PLATFORM_OPTIONS, APP_VERSION_PLATFORM_LABELS } from '@/types/Platform/AppVersions/appVersion';
import type { AppVersion, AppVersionFilters, AppVersionPlatform } from '@/types/Platform/AppVersions/appVersion';

const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('app-versions:create'));
const canUpdate = computed(() => authStore.hasPermission('app-versions:update'));

const pageIndex = ref(1);
const perPage = ref(10);
const platform = ref<AppVersionPlatform | undefined>(undefined);
const status = ref<'all' | 'active' | 'inactive'>('all');
const isCheckOpen = ref(false);

const queryFilters = computed<AppVersionFilters>(() => {
  const f: AppVersionFilters = { page: pageIndex.value, per_page: perPage.value };
  if (platform.value) f.platform = platform.value;
  if (status.value !== 'all') f.is_active = status.value === 'active';
  return f;
});

const { data, isLoading } = useAppVersionsQuery(queryFilters);

const hasActiveFilters = computed(() => platform.value !== undefined || status.value !== 'all');

// Kembali ke halaman 1 saat filter berubah agar tidak tertinggal di halaman yang sudah tidak ada
watch([platform, status], () => {
  pageIndex.value = 1;
});

const handleResetFilters = () => {
  platform.value = undefined;
  status.value = 'all';
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

// Badge platform: warna dan ikon khas tiap platform agar mudah dibedakan sekilas
const PLATFORM_BADGE: Record<AppVersionPlatform, { variant: BadgeVariants['variant']; icon: Component }> = {
  Android: { variant: 'success', icon: Bot },
  iOS: { variant: 'navy', icon: Apple },
  Web: { variant: 'teal', icon: Globe },
};

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

const columns: ColumnDef<AppVersion>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'version',
    header: 'Versi',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.version),
      h('span', { class: 'text-xs text-slate-500' }, `Build ${row.original.build_number} (min ${row.original.min_supported_build_number})`),
    ])
  },
  {
    id: 'platform',
    header: 'Platform',
    cell: ({ row }) => {
      const badge = PLATFORM_BADGE[row.original.platform];
      return h(Badge, { variant: badge.variant, class: 'gap-1.5 px-2.5 py-1' }, () => [
        h(badge.icon, { class: 'w-3.5 h-3.5' }),
        APP_VERSION_PLATFORM_LABELS[row.original.platform],
      ]);
    }
  },
  {
    id: 'title',
    header: 'Rilis',
    cell: ({ row }) => h('div', { class: 'flex flex-col max-w-sm' }, [
      h('span', { class: 'text-sm font-semibold text-slate-700' }, row.original.title),
      h('span', { class: 'text-xs text-slate-500' }, `${row.original.changelog.length} catatan`
        + (row.original.blacklisted_build_numbers.length ? `, ${row.original.blacklisted_build_numbers.length} build diblokir` : '')),
    ])
  },
  {
    id: 'force',
    header: 'Pembaruan',
    cell: ({ row }) => h(Badge, { variant: row.original.is_force_update ? 'destructive' : 'secondary' }, () => row.original.is_force_update ? 'Wajib' : 'Anjuran')
  },
  {
    id: 'is_active',
    header: 'Status',
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => row.original.is_active ? 'Aktif' : 'Nonaktif')
  },
  {
    id: 'released_at',
    header: 'Dirilis',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600 whitespace-nowrap' }, formatDate(row.original.released_at))
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, {
        variant: 'outline',
        size: 'icon',
        title: 'Buka URL unduhan',
        onClick: () => window.open(row.original.download_url, '_blank', 'noopener')
      }, () => h(ExternalLink, { class: 'w-4 h-4 text-blue-600' })),
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: 'Edit',
        onClick: () => router.push({ name: 'platform.app-versions.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4' })),
    ])
  }
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Versi Aplikasi"
      subtitle="Kelola rilis aplikasi, catatan perubahan, dan aturan pembaruan wajib per platform."
      :icon="Rocket"
    >
      <template #action>
        <div class="flex flex-wrap gap-2">
          <Button variant="outline" @click="isCheckOpen = true">
            <FlaskConical class="w-4 h-4" /> Uji Cek Versi
          </Button>
          <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'platform.app-versions.create' })">
            <Plus class="w-4 h-4" /> Tambah Rilis
          </Button>
        </div>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <Select
          :model-value="platform ?? 'all'"
          @update:model-value="(v) => { platform = v === 'all' ? undefined : (String(v) as AppVersionPlatform); pageIndex = 1; }"
        >
          <SelectTrigger class="w-full"><SelectValue placeholder="Platform" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Platform</SelectItem>
            <SelectItem v-for="p in APP_VERSION_PLATFORM_OPTIONS" :key="p" :value="p">{{ APP_VERSION_PLATFORM_LABELS[p] }}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          :model-value="status"
          @update:model-value="(v) => { status = String(v) as 'all' | 'active' | 'inactive'; pageIndex = 1; }"
        >
          <SelectTrigger class="w-full"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="active">Aktif</SelectItem>
            <SelectItem value="inactive">Nonaktif</SelectItem>
          </SelectContent>
        </Select>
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

    <CheckVersionDialog v-model:open="isCheckOpen" />
  </div>
</template>
