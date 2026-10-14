<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { h, ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTrashedFilesQuery } from '@/hooks/System/FileTrash/fileTrash.queries';
import { useRestoreFileMutation, useForceDeleteFileMutation } from '@/hooks/System/FileTrash/fileTrash.mutations';
import { Trash2, RotateCcw, AlertTriangle } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { TrashedFile, FileTrashFilters } from '@/types/System/FileTrash/fileTrash';

const { t } = useI18n();
const authStore = useAuthStore();
const pageIndex = ref(1);

const canRestore = computed(() => authStore.hasPermission('file-trash:update'));
const canForceDelete = computed(() => authStore.hasPermission('file-trash:delete'));

const CATEGORY_OPTIONS = ['Certificate', 'Report', 'Documentation', 'Letter', 'Signature', 'Avatar', 'Feedback'];
const DOCUMENT_TYPE_OPTIONS = ['Photo', 'Video', 'PDF', 'Word', 'Excel'];

const filters = ref<FileTrashFilters>({
  page: 1, per_page: 10, search: '', category: 'all', document_type: 'all'
});

const queryFilters = computed<FileTrashFilters>(() => {
  const f: FileTrashFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.category && filters.value.category !== 'all') f.category = filters.value.category;
  if (filters.value.document_type && filters.value.document_type !== 'all') f.document_type = filters.value.document_type;
  return f;
});

const { data, isLoading } = useTrashedFilesQuery(queryFilters);
const { mutate: restoreFile, isPending: isRestoring } = useRestoreFileMutation();
const { mutate: forceDeleteFile, isPending: isForceDeleting } = useForceDeleteFileMutation();

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
         (filters.value.category !== undefined && filters.value.category !== 'all') ||
         (filters.value.document_type !== undefined && filters.value.document_type !== 'all');
});

watch(() => [filters.value.search, filters.value.category, filters.value.document_type], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '', category: 'all', document_type: 'all' };
  pageIndex.value = 1;
};

const handleRestore = async (id: number) => {
  if (await confirmDialog({ title: t('ui.confirm.title'), message: t('system.fileTrash.confirmRestore') })) {
    restoreFile(id);
  }
};

const handleForceDelete = async (id: number) => {
  if (await confirmDialog({ title: t('ui.confirm.title'), message: t('system.fileTrash.confirmForceDelete') })) {
    forceDeleteFile(id);
  }
};

function formatBytes(bytes: number, decimals = 2) {
  if (!+bytes) return `0 ${t('system.fileTrash.bytes')}`;
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = [t('system.fileTrash.bytes'), 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

const columns = computed<ColumnDef<TrashedFile>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('system.common.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'file_info',
    header: t('system.fileTrash.columns.fileInfo'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity truncate max-w-48 md:max-w-xs', title: row.original.original_name }, row.original.original_name),
      h('span', { class: 'text-xs text-slate-500' }, `${formatBytes(row.original.file_size)} • ${row.original.mime_type}`)
    ])
  },
  {
    id: 'uploader',
    header: t('system.fileTrash.columns.uploader'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.uploader ? row.original.uploader.full_name : t('system.fileTrash.unknownUploader'))
  },
  {
    accessorKey: 'deleted_at',
    header: t('system.fileTrash.columns.deletedAt'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, formatDate(row.original.deleted_at))
  },
  {
    accessorKey: 'days_remaining',
    header: t('system.fileTrash.columns.retention'),
    cell: ({ row }) => {
      const days = row.original.days_remaining;
      const isCritical = days < 7;
      return h(Badge, { variant: isCritical ? 'destructive' : 'secondary' }, () => t('system.fileTrash.daysLeft', { days }));
    }
  },
  {
    id: 'actions',
    header: t('system.common.action'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canRestore.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('system.fileTrash.restore'),
          disabled: isRestoring.value || isForceDeleting.value,
          onClick: () => handleRestore(row.original.id)
        }, () => h(RotateCcw, { class: 'w-4 h-4 text-teal-internity' })),
        canForceDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('system.fileTrash.forceDelete'),
          disabled: isRestoring.value || isForceDeleting.value,
          onClick: () => handleForceDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};

const handlePerPageChange = (newPerPage: number) => {
  filters.value.per_page = newPerPage;
  filters.value.page = 1;
  pageIndex.value = 1;
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('system.fileTrash.title')"
      :subtitle="t('system.fileTrash.subtitle')"
      :icon="Trash2"
    />

    <div class="bg-amber-50/50 rounded-md border border-amber-100 p-4 text-sm text-amber-800 flex items-start gap-3 mb-4">
      <AlertTriangle class="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
      <div>
        <h4 class="font-bold text-amber-900 mb-1">{{ t('system.fileTrash.retentionTitle') }}</h4>
        <p>{{ t('system.fileTrash.retentionDescription') }}</p>
      </div>
    </div>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1 max-w-md">
          <Input 
            v-model="filters.search" 
            :placeholder="t('system.fileTrash.searchPlaceholder')"
            class="w-full"
          />
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filters.category">
            <SelectTrigger>
              <SelectValue :placeholder="t('system.fileTrash.allCategories')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('system.fileTrash.allCategories') }}</SelectItem>
              <SelectItem v-for="c in CATEGORY_OPTIONS" :key="c" :value="c">{{ t(`system.fileTrash.category.${c}`) }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filters.document_type">
            <SelectTrigger>
              <SelectValue :placeholder="t('system.fileTrash.allTypes')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('system.fileTrash.allTypes') }}</SelectItem>
              <SelectItem v-for="dt in DOCUMENT_TYPE_OPTIONS" :key="dt" :value="dt">{{ t(`system.fileTrash.documentType.${dt}`) }}</SelectItem>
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
      :per-page="filters.per_page || 10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
