<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { translateOr } from '@/lib/display';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useLegalDocumentsQuery } from '@/hooks/Platform/LegalDocuments/legalDocument.queries';
import { 
  usePublishLegalDocumentMutation, 
  useDeleteLegalDocumentMutation 
} from '@/hooks/Platform/LegalDocuments/legalDocument.mutations';
import { FileText, Plus, UploadCloud, Send, Eye, Edit, Trash2, Info, X } from '@lucide/vue';
import type { LegalDocument } from '@/types/Platform/LegalDocuments/legalDocument';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('legal-documents:create'));
const canUpdate = computed(() => authStore.hasPermission('legal-documents:update'));
const canDelete = computed(() => authStore.hasPermission('legal-documents:delete'));

const isDetailOpen = ref(false);
const selectedDocument = ref<LegalDocument | null>(null);

const handleView = (doc: LegalDocument) => {
  selectedDocument.value = doc;
  isDetailOpen.value = true;
};

const handlePublishFromModal = () => {
  const doc = selectedDocument.value;
  if (!doc) return;
  confirmThen({ title: t('ui.confirm.title'), message: t('platform.legalDocuments.index.confirmPublish'), confirmText: t('platform.legalDocuments.index.publish'), variant: 'navy' }, () => {
    publishDocument(doc.id);
    isDetailOpen.value = false;
  });
};

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();
const filters = ref<{ type?: string; is_published?: string }>({
  type: 'all', is_published: 'all'
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: pageIndex.value, per_page: perPage.value };
  if (filters.value.type && filters.value.type !== 'all') f.type = filters.value.type;
  if (filters.value.is_published && filters.value.is_published !== 'all') f.is_published = filters.value.is_published;
  return f;
});

const { data, isLoading } = useLegalDocumentsQuery(queryFilters);
const { mutate: publishDocument } = usePublishLegalDocumentMutation();
const { mutate: deleteDocument } = useDeleteLegalDocumentMutation();
const items = computed<LegalDocument[]>(() => data.value?.data?.data ?? []);

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('platform.legalDocuments.index.confirmDelete') }, () => deleteDocument(id));
};

const hasActiveFilters = computed(() => {
  return (filters.value.type !== undefined && filters.value.type !== 'all') ||
         (filters.value.is_published !== undefined && filters.value.is_published !== 'all');
});

watch(() => [filters.value.type, filters.value.is_published], resetPage);

const handleResetFilters = () => {
  filters.value = { type: 'all', is_published: 'all' };
  resetPagination();
};

const handlePublish = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('platform.legalDocuments.index.confirmPublish'), confirmText: t('platform.legalDocuments.index.publish'), variant: 'navy' }, () => publishDocument(id));
};

const getTypeName = (type: string): string => translateOr(`platform.legalDocuments.type.${type}`, type);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('platform.legalDocuments.index.title')"
      :subtitle="t('platform.legalDocuments.index.subtitle')"
      :icon="FileText"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'platform.legal-documents.create' })">
          <Plus class="w-4 h-4" />
          {{ t('platform.legalDocuments.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <div class="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50/70 p-4 text-blue-900">
      <Info class="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
      <div class="space-y-1">
        <p class="text-sm font-semibold">{{ t('platform.legalDocuments.index.noticeTitle') }}</p>
        <p class="text-xs text-blue-800 leading-relaxed">{{ t('platform.legalDocuments.index.noticeDescription') }}</p>
      </div>
    </div>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Select v-model="filters.type">
            <SelectTrigger>
              <SelectValue :placeholder="t('platform.legalDocuments.index.allTypes')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('platform.legalDocuments.index.allTypes') }}</SelectItem>
              <SelectItem value="terms_and_conditions">{{ t('platform.legalDocuments.type.terms_and_conditions') }}</SelectItem>
              <SelectItem value="privacy_policy">{{ t('platform.legalDocuments.type.privacy_policy') }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="filters.is_published">
            <SelectTrigger>
              <SelectValue :placeholder="t('platform.legalDocuments.index.allStatuses')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('platform.legalDocuments.index.allStatuses') }}</SelectItem>
              <SelectItem value="1">{{ t('platform.legalDocuments.index.activePublished') }}</SelectItem>
              <SelectItem value="0">{{ t('platform.legalDocuments.index.draft') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('platform.legalDocuments.index.columns.number') }}</TableHead>
              <TableHead>{{ t('platform.legalDocuments.index.columns.title') }}</TableHead>
              <TableHead>{{ t('platform.legalDocuments.index.columns.version') }}</TableHead>
              <TableHead>{{ t('platform.legalDocuments.index.columns.type') }}</TableHead>
              <TableHead>{{ t('platform.legalDocuments.index.columns.status') }}</TableHead>
              <TableHead>{{ t('platform.legalDocuments.index.columns.createdAt') }}</TableHead>
              <TableHead>{{ t('platform.legalDocuments.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>{{ row.title }}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{{ row.version }}</Badge>
                </TableCell>
                <TableCell>{{ getTypeName(row.type) }}</TableCell>
                <TableCell>
                  <Badge :variant="row.is_published ? 'success' : 'secondary'">
                    {{ row.is_published ? t('platform.legalDocuments.index.active') : t('platform.legalDocuments.index.draft') }}
                  </Badge>
                </TableCell>
                <TableCell>{{ formatDate(row.created_at) }}</TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('platform.legalDocuments.index.view')"
                      @click="handleView(row)"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canUpdate && !row.is_published"
                      variant="outline"
                      size="icon"
                      :title="t('platform.legalDocuments.index.edit')"
                      @click="router.push({ name: 'platform.legal-documents.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canUpdate && !row.is_published"
                      variant="outline"
                      size="icon"
                      :title="t('platform.legalDocuments.index.publish')"
                      @click="handlePublish(row.id)"
                    >
                      <Send class="w-4 h-4 text-blue-600" />
                    </Button>
                    <Button
                      v-if="canDelete && !row.is_published"
                      variant="destructive"
                      size="icon"
                      :title="t('platform.legalDocuments.index.delete')"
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

    <Dialog :open="isDetailOpen" @update:open="isDetailOpen = $event">
      <DialogContent class="max-w-2xl flex flex-col">
        <DialogHeader class="border-b pb-4">
          <div class="flex items-center gap-2">
            <Badge variant="secondary">{{ selectedDocument?.version }}</Badge>
            <Badge :variant="selectedDocument?.is_published ? 'success' : 'secondary'">
              {{ selectedDocument?.is_published ? t('platform.legalDocuments.index.active') : t('platform.legalDocuments.index.draft') }}
            </Badge>
            <Badge variant="teal">{{ selectedDocument ? getTypeName(selectedDocument.type) : '' }}</Badge>
          </div>
          <DialogTitle class="text-xl font-bold text-navy-internity mt-2">
            {{ selectedDocument?.title }}
          </DialogTitle>
          <DialogDescription class="text-xs text-slate-500">
            {{ t('platform.legalDocuments.index.detail.meta', {
              author: selectedDocument?.author?.full_name || selectedDocument?.author?.username || '-',
              date: selectedDocument ? formatDate(selectedDocument.created_at) : '-'
            }) }}
          </DialogDescription>
        </DialogHeader>

        <div class="overflow-y-auto max-h-96 py-4 space-y-4">
          <div v-if="selectedDocument?.content_hash" class="rounded-md bg-slate-50 border p-2.5 text-xs text-slate-600">
            <span class="font-semibold text-slate-700">{{ t('platform.legalDocuments.index.detail.contentHash') }}:</span>
            <code class="ml-1 font-mono text-xs text-slate-800 break-all">{{ selectedDocument.content_hash }}</code>
          </div>

          <div class="space-y-1.5">
            <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {{ t('platform.legalDocuments.create.contentLabel') }}
            </h4>
            <div class="rounded-lg border bg-slate-50/50 p-4 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
              {{ selectedDocument?.content }}
            </div>
          </div>
        </div>

        <DialogFooter class="border-t pt-4 flex items-center gap-2">
          <Button variant="outline" @click="isDetailOpen = false">
            <X class="w-4 h-4" />
            {{ t('ui.dialog.close') }}
          </Button>
          <Button
            v-if="canUpdate && selectedDocument && !selectedDocument.is_published"
            variant="navy"
            @click="handlePublishFromModal"
          >
            <UploadCloud class="w-4 h-4" />
            {{ t('platform.legalDocuments.index.publish') }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
