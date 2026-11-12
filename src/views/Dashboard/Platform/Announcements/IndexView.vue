<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { usePagination } from '@/composables/Common/usePagination';
import { bulkSelectColumn, useBulkSelection } from '@/composables/Common/useBulkSelection';
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate, formatDateTime } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import BulkActionBar from '@/components/ui/BulkActionBar.vue';
import BulkResultDialog from '@/components/ui/BulkResultDialog.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { usePlatformAnnouncementsQuery } from '@/hooks/Platform/Announcements/platformAnnouncement.queries';
import {
  useBulkActivatePlatformAnnouncementsMutation,
  useBulkDeactivatePlatformAnnouncementsMutation,
  useDeletePlatformAnnouncementMutation,
  useActivatePlatformAnnouncementMutation,
  useDeactivatePlatformAnnouncementMutation 
} from '@/hooks/Platform/Announcements/platformAnnouncement.mutations';
import { Megaphone, Plus, Trash2, Edit, CheckCircle, Ban } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import { PLATFORM_ANNOUNCEMENT_SEVERITY_VARIANTS } from '@/types/Platform/Announcements/platformAnnouncement';
import type { PlatformAnnouncement } from '@/types/Platform/Announcements/platformAnnouncement';
import type { BulkResult } from '@/types/api';

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('platform-announcements:create'));
const canUpdate = computed(() => authStore.hasPermission('platform-announcements:update'));
const canDelete = computed(() => authStore.hasPermission('platform-announcements:delete'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();
const filters = ref<{ type?: string; severity?: string; is_active?: string; is_blocking?: string }>({
  type: 'all', severity: 'all', is_active: 'all', is_blocking: 'all'
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: pageIndex.value, per_page: perPage.value };
  if (filters.value.type && filters.value.type !== 'all') f.type = filters.value.type;
  if (filters.value.severity && filters.value.severity !== 'all') f.severity = filters.value.severity;
  if (filters.value.is_active && filters.value.is_active !== 'all') f.is_active = filters.value.is_active;
  if (filters.value.is_blocking && filters.value.is_blocking !== 'all') f.is_blocking = filters.value.is_blocking;
  return f;
});

const { data, isLoading } = usePlatformAnnouncementsQuery(queryFilters);
const { mutate: deleteAnnouncement } = useDeletePlatformAnnouncementMutation();
const { mutate: activateAnnouncement } = useActivatePlatformAnnouncementMutation();
const { mutate: deactivateAnnouncement } = useDeactivatePlatformAnnouncementMutation();
const { mutate: bulkActivate, isPending: isBulkActivating } = useBulkActivatePlatformAnnouncementsMutation();
const { mutate: bulkDeactivate, isPending: isBulkDeactivating } = useBulkDeactivatePlatformAnnouncementsMutation();

const announcements = computed<PlatformAnnouncement[]>(() => data.value?.data?.data ?? []);
const selection = useBulkSelection();
const { selectedIds } = selection;
const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

watch(queryFilters, selection.clear);

const handleBulkDone = (res: { data: BulkResult }) => {
  selection.clear();
  if (res.data.skipped.length > 0) {
    bulkResult.value = res.data;
    showResult.value = true;
  }
};

const handleBulkActivate = () => {
  confirmThen(
    { title: t('ui.confirm.title'), message: t('platform.announcements.index.confirmBulkActivate', { count: selectedIds.value.length }) },
    () => bulkActivate({ announcement_ids: selectedIds.value }, { onSuccess: handleBulkDone })
  );
};

const handleBulkDeactivate = () => {
  confirmThen(
    { title: t('ui.confirm.title'), message: t('platform.announcements.index.confirmBulkDeactivate', { count: selectedIds.value.length }) },
    () => bulkDeactivate({ announcement_ids: selectedIds.value }, { onSuccess: handleBulkDone })
  );
};

const hasActiveFilters = computed(() => {
  return (filters.value.type !== undefined && filters.value.type !== 'all') ||
         (filters.value.severity !== undefined && filters.value.severity !== 'all') ||
         (filters.value.is_active !== undefined && filters.value.is_active !== 'all') ||
         (filters.value.is_blocking !== undefined && filters.value.is_blocking !== 'all');
});

watch(() => [filters.value.type, filters.value.severity, filters.value.is_active, filters.value.is_blocking], resetPage);

const handleResetFilters = () => {
  filters.value = { type: 'all', severity: 'all', is_active: 'all', is_blocking: 'all' };
  resetPagination();
};

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('platform.announcements.index.confirmDelete') }, () => deleteAnnouncement(id));
};

const handleToggleActive = (row: PlatformAnnouncement) => {
  if (row.is_active) {
    confirmThen({ title: t('ui.confirm.title'), message: t('platform.announcements.index.confirmDeactivate') }, () => deactivateAnnouncement(row.id));
  } else {
    confirmThen({ title: t('ui.confirm.title'), message: t('platform.announcements.index.confirmActivate') }, () => activateAnnouncement(row.id));
  }
};

const typeLabel = (value: string) => (te(`platform.announcements.type.${value}`) ? t(`platform.announcements.type.${value}`) : value);
const severityLabel = (value: string) => (te(`platform.announcements.severity.${value}`) ? t(`platform.announcements.severity.${value}`) : value);

const columns = computed<ColumnDef<PlatformAnnouncement>[]>(() => [
  ...(canUpdate.value ? [bulkSelectColumn<PlatformAnnouncement>({
    selection,
    rows: () => announcements.value,
    title: t('platform.announcements.index.selectAll')
  })] : []),
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('platform.announcements.index.columns.number')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'title',
    header: t('platform.announcements.index.columns.title'),
  },
  {
    accessorKey: 'type',
    header: t('platform.announcements.index.columns.type'),
    cell: ({ row }) => h('span', { class: 'capitalize' }, typeLabel(row.original.type)),
  },
  {
    accessorKey: 'severity',
    header: t('platform.announcements.index.columns.severity'),
    cell: ({ row }) => h(Badge, { variant: PLATFORM_ANNOUNCEMENT_SEVERITY_VARIANTS[row.original.severity] ?? 'outline' }, () => severityLabel(row.original.severity)),
  },
  {
    accessorKey: 'is_active',
    header: t('platform.announcements.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => row.original.is_active ? t('platform.announcements.index.active') : t('platform.announcements.index.inactive')),
  },
  {
    accessorKey: 'is_blocking',
    header: t('platform.announcements.index.columns.blocking'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_blocking ? 'destructive' : 'secondary' }, () => row.original.is_blocking ? t('platform.announcements.index.blocking') : t('platform.announcements.index.nonBlocking')),
  },
  {
    accessorKey: 'starts_at',
    header: t('platform.announcements.index.columns.startsAt'),
    cell: ({ row }) => h('span', formatDateTime(row.original.starts_at) || '-'),
  },
  {
    accessorKey: 'ends_at',
    header: t('platform.announcements.index.columns.endsAt'),
    cell: ({ row }) => h('span', formatDateTime(row.original.ends_at) || '-'),
  },
  {
    accessorKey: 'created_at',
    header: t('platform.announcements.index.columns.createdAt'),
    cell: ({ row }) => h('span', formatDate(row.original.created_at)),
  },
  {
    id: 'actions',
    header: t('platform.announcements.index.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: row.original.is_active ? 'destructive' : 'outline',
          size: 'icon',
          title: row.original.is_active ? t('platform.announcements.index.deactivate') : t('platform.announcements.index.activate'),
          onClick: () => handleToggleActive(row.original)
        }, () => row.original.is_active ? h(Ban, { class: 'w-4 h-4' }) : h(CheckCircle, { class: 'w-4 h-4 text-teal-600' })),
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('platform.shared.edit'),
          onClick: () => router.push({ name: 'platform.announcements.edit', params: { id: row.original.id } })
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('platform.shared.delete'),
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
      :title="t('platform.announcements.index.title')"
      :subtitle="t('platform.announcements.index.subtitle')"
      :icon="Megaphone"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'platform.announcements.create' })">
          <Plus class="w-4 h-4" />
          {{ t('platform.announcements.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <BulkActionBar v-if="canUpdate" :count="selectedIds.length" :limit-reached="selection.limitReached.value" @clear="selection.clear">
      <Button variant="navy" :disabled="isBulkActivating" @click="handleBulkActivate">
        <CheckCircle class="w-4 h-4" /> {{ t('platform.announcements.index.activateSelected') }}
      </Button>
      <Button variant="destructive" :disabled="isBulkDeactivating" @click="handleBulkDeactivate">
        <Ban class="w-4 h-4" /> {{ t('platform.announcements.index.deactivateSelected') }}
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
          <Select v-model="filters.type">
            <SelectTrigger>
              <SelectValue :placeholder="t('platform.announcements.index.allTypes')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('platform.announcements.index.allTypes') }}</SelectItem>
              <SelectItem value="announcement">{{ t('platform.announcements.type.announcement') }}</SelectItem>
              <SelectItem value="maintenance">{{ t('platform.announcements.type.maintenance') }}</SelectItem>
              <SelectItem value="incident">{{ t('platform.announcements.type.incident') }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="filters.severity">
            <SelectTrigger>
              <SelectValue :placeholder="t('platform.announcements.index.allSeverities')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('platform.announcements.index.allSeverities') }}</SelectItem>
              <SelectItem value="info">{{ t('platform.announcements.severity.info') }}</SelectItem>
              <SelectItem value="warning">{{ t('platform.announcements.severity.warning') }}</SelectItem>
              <SelectItem value="critical">{{ t('platform.announcements.severity.critical') }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="filters.is_active">
            <SelectTrigger>
              <SelectValue :placeholder="t('platform.announcements.index.allStatuses')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('platform.announcements.index.allStatuses') }}</SelectItem>
              <SelectItem value="1">{{ t('platform.announcements.index.active') }}</SelectItem>
              <SelectItem value="0">{{ t('platform.announcements.index.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="filters.is_blocking">
            <SelectTrigger>
              <SelectValue :placeholder="t('platform.announcements.index.allBlocking')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('platform.announcements.index.allBlocking') }}</SelectItem>
              <SelectItem value="1">{{ t('platform.announcements.index.blocking') }}</SelectItem>
              <SelectItem value="0">{{ t('platform.announcements.index.nonBlocking') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </template>
    </BaseTable>

    <BulkResultDialog
      v-model:open="showResult"
      :title="t('platform.announcements.index.bulkResultTitle')"
      entity="announcement"
      :result="bulkResult"
    />
  </div>
</template>
