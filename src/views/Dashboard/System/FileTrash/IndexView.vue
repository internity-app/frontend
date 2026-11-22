<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useTrashedFilesQuery } from '@/hooks/System/FileTrash/fileTrash.queries';
import { useRestoreFileMutation, useForceDeleteFileMutation } from '@/hooks/System/FileTrash/fileTrash.mutations';
import { Trash2, RotateCcw, AlertTriangle } from '@lucide/vue';
import type { TrashedFile, FileTrashFilters } from '@/types/System/FileTrash/fileTrash';

const { t } = useI18n();
const authStore = useAuthStore();
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const canRestore = computed(() => authStore.hasPermission('file-trash:update'));
const canForceDelete = computed(() => authStore.hasPermission('file-trash:delete'));

const CATEGORY_OPTIONS = ['Certificate', 'Report', 'Documentation', 'Letter', 'Signature', 'Avatar', 'Feedback'];
const DOCUMENT_TYPE_OPTIONS = ['Photo', 'Video', 'PDF', 'Word', 'Excel'];

const filters = ref<FileTrashFilters>({
  search: '', category: 'all', document_type: 'all'
});

const queryFilters = computed<FileTrashFilters>(() => {
  const f: FileTrashFilters = { page: pageIndex.value, per_page: perPage.value };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.category && filters.value.category !== 'all') f.category = filters.value.category;
  if (filters.value.document_type && filters.value.document_type !== 'all') f.document_type = filters.value.document_type;
  return f;
});

const { data, isLoading } = useTrashedFilesQuery(queryFilters);
const { mutate: restoreFile, isPending: isRestoring } = useRestoreFileMutation();
const { mutate: forceDeleteFile, isPending: isForceDeleting } = useForceDeleteFileMutation();
const items = computed<TrashedFile[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
         (filters.value.category !== undefined && filters.value.category !== 'all') ||
         (filters.value.document_type !== undefined && filters.value.document_type !== 'all');
});

watch(() => [filters.value.search, filters.value.category, filters.value.document_type], resetPage);

const handleResetFilters = () => {
  filters.value = { search: '', category: 'all', document_type: 'all' };
  resetPagination();
};

const handleRestore = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('system.fileTrash.confirmRestore') }, () => restoreFile(id));
};

const handleForceDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('system.fileTrash.confirmForceDelete') }, () => forceDeleteFile(id));
};

function formatBytes(bytes: number, decimals = 2) {
  if (!+bytes) return `0 ${t('system.fileTrash.bytes')}`;
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = [t('system.fileTrash.bytes'), 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="filters.search"
            :placeholder="t('system.fileTrash.searchPlaceholder')"
          />
          <Select v-model="filters.category">
            <SelectTrigger>
              <SelectValue :placeholder="t('system.fileTrash.allCategories')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('system.fileTrash.allCategories') }}</SelectItem>
              <SelectItem v-for="c in CATEGORY_OPTIONS" :key="c" :value="c">{{ t(`system.fileTrash.category.${c}`) }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="filters.document_type">
            <SelectTrigger>
              <SelectValue :placeholder="t('system.fileTrash.allTypes')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('system.fileTrash.allTypes') }}</SelectItem>
              <SelectItem v-for="dt in DOCUMENT_TYPE_OPTIONS" :key="dt" :value="dt">{{ t(`system.fileTrash.documentType.${dt}`) }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('system.common.no') }}</TableHead>
              <TableHead>{{ t('system.fileTrash.columns.fileInfo') }}</TableHead>
              <TableHead>{{ t('system.fileTrash.columns.uploader') }}</TableHead>
              <TableHead>{{ t('system.fileTrash.columns.deletedAt') }}</TableHead>
              <TableHead>{{ t('system.fileTrash.columns.retention') }}</TableHead>
              <TableHead>{{ t('system.common.action') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="max-w-48 truncate font-bold text-navy-internity md:max-w-xs" :title="row.file_name">{{ row.file_name }}</span>
                    <span class="text-xs text-slate-500">{{ formatBytes(row.file_size) }} &bull; {{ row.mime_type }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ row.uploader ? row.uploader.full_name : t('system.fileTrash.unknownUploader') }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ formatDate(row.deleted_at) }}</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.days_remaining < 7 ? 'destructive' : 'secondary'">
                    {{ t('system.fileTrash.daysLeft', { days: row.days_remaining }) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canRestore"
                      variant="outline"
                      size="icon"
                      :title="t('system.fileTrash.restore')"
                      :disabled="isRestoring || isForceDeleting"
                      @click="handleRestore(row.id)"
                    >
                      <RotateCcw class="w-4 h-4 text-teal-600" />
                    </Button>
                    <Button
                      v-if="canForceDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('system.fileTrash.forceDelete')"
                      :disabled="isRestoring || isForceDeleting"
                      @click="handleForceDelete(row.id)"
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
