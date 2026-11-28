<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { formatDate } from '@/lib/date';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useSchoolAnnouncementsQuery } from '@/hooks/School/Announcements/announcement.queries';
import { useDeleteAnnouncementMutation } from '@/hooks/School/Announcements/announcement.mutations';
import { Megaphone, Plus, Trash2, Edit } from '@lucide/vue';
import type { SchoolAnnouncement, AnnouncementStatus } from '@/types/School/Announcements/announcement';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('announcements:create'));
const canUpdate = computed(() => authStore.hasPermission('announcements:update'));
const canDelete = computed(() => authStore.hasPermission('announcements:delete'));
const canManageRow = (row: SchoolAnnouncement) =>
  authStore.hasPermission('announcements:scope-school') || row.creator?.id === authStore.user?.id;

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const filterType = ref<'all' | 'announcement' | 'vacancy'>('all');
const filterStatus = ref<'all' | AnnouncementStatus>('all');
const debouncedSearch = useDebounce(search, 400);

const statusOptions = computed<{ value: AnnouncementStatus; label: string }[]>(() => [
  { value: 'published', label: t('schoolFeedback.announcements.status.published') },
  { value: 'scheduled', label: t('schoolFeedback.announcements.status.scheduled') },
  { value: 'expired', label: t('schoolFeedback.announcements.status.expired') },
]);
const statusLabel = (status: AnnouncementStatus) => t(`schoolFeedback.announcements.status.${status}`);
const STATUS_VARIANTS: Record<AnnouncementStatus, BadgeVariants['variant']> = {
  published: 'success',
  scheduled: 'warning',
  expired: 'outline',
};

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterType.value !== 'all') f.type = filterType.value;
  if (filterStatus.value !== 'all') f.status = filterStatus.value;
  return f;
});

watch([debouncedSearch, filterType, filterStatus], resetPage);

const { data, isLoading } = useSchoolAnnouncementsQuery(queryFilters);
const { mutate: deleteAnnouncement } = useDeleteAnnouncementMutation();
const items = computed<SchoolAnnouncement[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() => search.value.trim() !== '' || filterType.value !== 'all' || filterStatus.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  filterType.value = 'all';
  filterStatus.value = 'all';
  resetPage();
};

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolFeedback.announcements.index.deleteMessage') }, () => deleteAnnouncement(id));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolFeedback.announcements.index.title')"
      :subtitle="t('schoolFeedback.announcements.index.subtitle')"
      :icon="Megaphone"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.announcements.create' })">
          <Plus class="w-4 h-4" />
          {{ t('schoolFeedback.announcements.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="search"
            :placeholder="t('schoolFeedback.announcements.index.searchPlaceholder')"
          />
          <Select v-model="filterType">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolFeedback.announcements.index.allTypes')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolFeedback.announcements.index.allTypes') }}</SelectItem>
              <SelectItem value="announcement">{{ t('schoolFeedback.announcements.type.announcement') }}</SelectItem>
              <SelectItem value="vacancy">{{ t('schoolFeedback.announcements.type.vacancy') }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="filterStatus">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolFeedback.announcements.index.allStatuses')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolFeedback.announcements.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="opt in statusOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolFeedback.common.number') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.announcements.index.columns.title') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.announcements.index.columns.type') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.announcements.index.columns.target') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.announcements.index.columns.status') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.announcements.index.columns.created') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.common.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>{{ row.title }}</TableCell>
                <TableCell>
                  <Badge :variant="row.type === 'vacancy' ? 'teal' : 'navy'">
                    {{ row.type === 'vacancy' ? t('schoolFeedback.announcements.type.vacancy') : t('schoolFeedback.announcements.type.announcement') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  {{ row.target_type === 'all_school' ? t('schoolFeedback.announcements.target.all') : t('schoolFeedback.announcements.target.specificMajors') }}
                </TableCell>
                <TableCell>
                  <Badge v-if="row.status" :variant="STATUS_VARIANTS[row.status]">{{ statusLabel(row.status) }}</Badge>
                  <span v-else>-</span>
                </TableCell>
                <TableCell>{{ formatDate(row.created_at) }}</TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate && canManageRow(row)"
                      variant="outline"
                      size="icon"
                      :title="t('schoolFeedback.common.edit')"
                      @click="router.push({ name: 'school.announcements.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete && canManageRow(row)"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolFeedback.common.delete')"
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
  </div>
</template>






