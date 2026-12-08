<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { usePagination } from '@/composables/Common/usePagination';
import { useBulkSelection } from '@/composables/Common/useBulkSelection';
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate, formatDateTime } from '@/lib/date';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import BulkActionBar from '@/components/shared/BulkActionBar.vue';
import BulkResultDialog from '@/components/shared/BulkResultDialog.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { usePlatformAnnouncementsQuery } from '@/hooks/Platform/Announcements/platformAnnouncement.queries';
import {
  useBulkActivatePlatformAnnouncementsMutation,
  useBulkDeactivatePlatformAnnouncementsMutation,
  useDeletePlatformAnnouncementMutation,
  useActivatePlatformAnnouncementMutation,
  useDeactivatePlatformAnnouncementMutation 
} from '@/hooks/Platform/Announcements/platformAnnouncement.mutations';
import { Megaphone, Plus, Trash2, Edit, CheckCircle, Ban } from '@lucide/vue';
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
const filters = ref<{ type?: string; severity?: string; status?: string; is_blocking?: string }>({
  type: 'all', severity: 'all', status: 'all', is_blocking: 'all'
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: pageIndex.value, per_page: perPage.value };
  if (filters.value.type && filters.value.type !== 'all') f.type = filters.value.type;
  if (filters.value.severity && filters.value.severity !== 'all') f.severity = filters.value.severity;
  if (filters.value.status && filters.value.status !== 'all') f.status = filters.value.status;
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
const selectableIds = computed(() => announcements.value.map((a) => a.id));
const allSelected = computed(() => selectableIds.value.length > 0 && selectableIds.value.every(selection.isSelected));
const someSelected = computed(() => !allSelected.value && selectableIds.value.some(selection.isSelected));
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
    { title: t('ui.confirm.title'), message: t('platform.announcements.index.confirmBulkActivate', { count: selectedIds.value.length }), confirmText: t('platform.announcements.index.activate'), variant: 'navy' },
    () => bulkActivate({ announcement_ids: selectedIds.value }, { onSuccess: handleBulkDone })
  );
};

const handleBulkDeactivate = () => {
  confirmThen(
    { title: t('ui.confirm.title'), message: t('platform.announcements.index.confirmBulkDeactivate', { count: selectedIds.value.length }), confirmText: t('platform.announcements.index.deactivate'), variant: 'navy' },
    () => bulkDeactivate({ announcement_ids: selectedIds.value }, { onSuccess: handleBulkDone })
  );
};

const hasActiveFilters = computed(() => {
  return (filters.value.type !== undefined && filters.value.type !== 'all') ||
         (filters.value.severity !== undefined && filters.value.severity !== 'all') ||
         (filters.value.status !== undefined && filters.value.status !== 'all') ||
         (filters.value.is_blocking !== undefined && filters.value.is_blocking !== 'all');
});

watch(() => [filters.value.type, filters.value.severity, filters.value.status, filters.value.is_blocking], resetPage);

const handleResetFilters = () => {
  filters.value = { type: 'all', severity: 'all', status: 'all', is_blocking: 'all' };
  resetPagination();
};

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('platform.announcements.index.confirmDelete') }, () => deleteAnnouncement(id));
};

const handleToggleActive = (row: PlatformAnnouncement) => {
  if (row.is_active) {
    confirmThen({ title: t('ui.confirm.title'), message: t('platform.announcements.index.confirmDeactivate'), confirmText: t('platform.announcements.index.deactivate'), variant: 'navy' }, () => deactivateAnnouncement(row.id));
  } else {
    confirmThen({ title: t('ui.confirm.title'), message: t('platform.announcements.index.confirmActivate'), confirmText: t('platform.announcements.index.activate'), variant: 'navy' }, () => activateAnnouncement(row.id));
  }
};

const typeLabel = (value: string) => (te(`platform.announcements.type.${value}`) ? t(`platform.announcements.type.${value}`) : value);
const severityLabel = (value: string) => (te(`platform.announcements.severity.${value}`) ? t(`platform.announcements.severity.${value}`) : value);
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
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
          <Select v-model="filters.status">
            <SelectTrigger>
              <SelectValue :placeholder="t('platform.announcements.index.allStatuses')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('platform.announcements.index.allStatuses') }}</SelectItem>
              <SelectItem value="active">{{ t('platform.announcements.index.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('platform.announcements.index.inactive') }}</SelectItem>
              <SelectItem value="expired">{{ t('platform.announcements.index.expired') }}</SelectItem>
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
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead v-if="canUpdate" class="w-10 text-center">
                <input
                  type="checkbox"
                  class="size-4 cursor-pointer rounded border-slate-300 text-teal-internity focus:ring-teal-internity disabled:cursor-not-allowed disabled:opacity-40"
                  :checked="allSelected"
                  :indeterminate="someSelected"
                  :disabled="selectableIds.length === 0"
                  :title="t('platform.announcements.index.selectAll')"
                  @change="selection.toggleAll(selectableIds)"
                />
              </TableHead>
              <TableHead class="text-center">{{ t('platform.announcements.index.columns.number') }}</TableHead>
              <TableHead>{{ t('platform.announcements.index.columns.title') }}</TableHead>
              <TableHead>{{ t('platform.announcements.index.columns.type') }}</TableHead>
              <TableHead>{{ t('platform.announcements.index.columns.severity') }}</TableHead>
              <TableHead>{{ t('platform.announcements.index.columns.status') }}</TableHead>
              <TableHead>{{ t('platform.announcements.index.columns.blocking') }}</TableHead>
              <TableHead>{{ t('platform.announcements.index.columns.startsAt') }}</TableHead>
              <TableHead>{{ t('platform.announcements.index.columns.endsAt') }}</TableHead>
              <TableHead>{{ t('platform.announcements.index.columns.createdAt') }}</TableHead>
              <TableHead>{{ t('platform.announcements.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="announcements.length">
              <TableRow v-for="(row, idx) in announcements" :key="row.id">
                <TableCell v-if="canUpdate" class="text-center">
                  <input
                    type="checkbox"
                    class="size-4 cursor-pointer rounded border-slate-300 text-teal-internity focus:ring-teal-internity disabled:cursor-not-allowed disabled:opacity-40"
                    :checked="selection.isSelected(row.id)"
                    :disabled="!selection.canSelect(row.id)"
                    @change="selection.toggle(row.id)"
                  />
                </TableCell>
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>{{ row.title }}</TableCell>
                <TableCell>
                  <span class="capitalize">{{ typeLabel(row.type) }}</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="PLATFORM_ANNOUNCEMENT_SEVERITY_VARIANTS[row.severity] ?? 'outline'">
                    {{ severityLabel(row.severity) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.status === 'active' ? 'success' : 'outline'">
                    {{ row.status === 'active' ? t('platform.announcements.index.active') : t('platform.announcements.index.inactive') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_blocking ? 'destructive' : 'outline'">
                    {{ row.is_blocking ? t('platform.announcements.index.blocking') : t('platform.announcements.index.nonBlocking') }}
                  </Badge>
                </TableCell>
                <TableCell>{{ formatDateTime(row.starts_at) || '-' }}</TableCell>
                <TableCell>{{ formatDateTime(row.ends_at) || '-' }}</TableCell>
                <TableCell>{{ formatDate(row.created_at) }}</TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      :variant="row.is_active ? 'destructive' : 'outline'"
                      size="icon"
                      :title="row.is_active ? t('platform.announcements.index.deactivate') : t('platform.announcements.index.activate')"
                      @click="handleToggleActive(row)"
                    >
                      <Ban v-if="row.is_active" class="w-4 h-4" />
                      <CheckCircle v-else class="w-4 h-4 text-teal-internity" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('platform.shared.edit')"
                      @click="router.push({ name: 'platform.announcements.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('platform.shared.delete')"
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

    <BulkResultDialog
      v-model:open="showResult"
      :title="t('platform.announcements.index.bulkResultTitle')"
      :result="bulkResult"
    />
  </div>
</template>
