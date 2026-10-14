<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { formatDate } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { useSchoolAnnouncementsQuery } from '@/hooks/School/Announcements/announcement.queries';
import { useDeleteAnnouncementMutation } from '@/hooks/School/Announcements/announcement.mutations';
import { Megaphone, Plus, Trash2, Edit } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { SchoolAnnouncement, AnnouncementStatus } from '@/types/School/Announcements/announcement';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('announcements:create'));
const canUpdate = computed(() => authStore.hasPermission('announcements:update'));
const canDelete = computed(() => authStore.hasPermission('announcements:delete'));

const currentPage = ref(1);
const perPage = ref(10);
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
  expired: 'secondary',
};

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: currentPage.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterType.value !== 'all') f.type = filterType.value;
  if (filterStatus.value !== 'all') f.status = filterStatus.value;
  return f;
});

watch([debouncedSearch, filterType, filterStatus], () => {
  currentPage.value = 1;
});

const { data, isLoading } = useSchoolAnnouncementsQuery(queryFilters);
const { mutate: deleteAnnouncement } = useDeleteAnnouncementMutation();

const hasActiveFilters = computed(() => search.value.trim() !== '' || filterType.value !== 'all' || filterStatus.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  filterType.value = 'all';
  filterStatus.value = 'all';
  currentPage.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  currentPage.value = 1;
};

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: t('ui.confirm.title'), message: t('schoolFeedback.announcements.index.deleteMessage') })) {
    deleteAnnouncement(id);
  }
};

const columns = computed<ColumnDef<SchoolAnnouncement>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolFeedback.common.number')),
    cell: ({ row }) => {
      const index = (currentPage.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'title',
    header: t('schoolFeedback.announcements.index.columns.title'),
  },
  {
    accessorKey: 'type',
    header: t('schoolFeedback.announcements.index.columns.type'),
    cell: ({ row }) => {
      const type = row.original.type;
      return h(Badge, { variant: type === 'vacancy' ? 'teal' : 'navy' }, () => type === 'vacancy' ? t('schoolFeedback.announcements.type.vacancy') : t('schoolFeedback.announcements.type.announcement'));
    }
  },
  {
    accessorKey: 'target_type',
    header: t('schoolFeedback.announcements.index.columns.target'),
    cell: ({ row }) => {
      const target = row.original.target_type;
      return h('span', target === 'all_school' ? t('schoolFeedback.announcements.target.all') : t('schoolFeedback.announcements.target.specificMajors'));
    }
  },
  {
    accessorKey: 'status',
    header: t('schoolFeedback.announcements.index.columns.status'),
    cell: ({ row }) => {
      const status = row.original.status;
      if (!status) return h('span', '-');
      return h(Badge, { variant: STATUS_VARIANTS[status] }, () => statusLabel(status));
    }
  },
  {
    accessorKey: 'created_at',
    header: t('schoolFeedback.announcements.index.columns.created'),
    cell: ({ row }) => {
      return h('span', formatDate(row.original.created_at));
    }
  },
  {
    id: 'actions',
    header: t('schoolFeedback.common.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolFeedback.common.edit'),
          onClick: () => router.push({ name: 'school.announcements.edit', params: { id: row.original.id } })
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolFeedback.common.delete'),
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

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input 
            v-model="search" 
            :placeholder="t('schoolFeedback.announcements.index.searchPlaceholder')"
            class="w-full"
          />
        </div>
        <div class="w-full sm:w-48">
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
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filterStatus">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolFeedback.announcements.index.allStatuses')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolFeedback.announcements.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="opt in statusOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</SelectItem>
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
  </div>
</template>






