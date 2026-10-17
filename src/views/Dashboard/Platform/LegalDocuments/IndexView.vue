<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import { useLegalDocumentsQuery } from '@/hooks/Platform/LegalDocuments/legalDocument.queries';
import { 
  usePublishLegalDocumentMutation, 
  useDeleteLegalDocumentMutation 
} from '@/hooks/Platform/LegalDocuments/legalDocument.mutations';
import { FileText, Plus, UploadCloud, Send, Eye, Edit, Trash2, Info, X } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { LegalDocument } from '@/types/Platform/LegalDocuments/legalDocument';

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('legal-documents:create'));
const canUpdate = computed(() => authStore.hasPermission('legal-documents:update'));
const canDelete = computed(() => authStore.hasPermission('legal-documents:delete'));
const canPublish = computed(() => authStore.hasPermission('legal-documents:update'));

const isDetailOpen = ref(false);
const selectedDocument = ref<LegalDocument | null>(null);

const handleView = (doc: LegalDocument) => {
  selectedDocument.value = doc;
  isDetailOpen.value = true;
};

const handlePublishFromModal = async () => {
  if (!selectedDocument.value) return;
  if (await confirmDialog({ title: t('ui.confirm.title'), message: t('platform.legalDocuments.index.confirmPublish') })) {
    publishDocument(selectedDocument.value.id);
    isDetailOpen.value = false;
  }
};

const pageIndex = ref(1);
const filters = ref<{ page: number; per_page: number; type?: string; is_published?: string }>({ 
  page: 1, per_page: 10, type: 'all', is_published: 'all' 
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page, per_page: filters.value.per_page };
  if (filters.value.type && filters.value.type !== 'all') f.type = filters.value.type;
  if (filters.value.is_published && filters.value.is_published !== 'all') f.is_published = filters.value.is_published;
  return f;
});

const { data, isLoading } = useLegalDocumentsQuery(queryFilters);
const { mutate: publishDocument } = usePublishLegalDocumentMutation();
const { mutate: deleteDocument } = useDeleteLegalDocumentMutation();

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: t('ui.confirm.title'), message: t('platform.legalDocuments.index.confirmDelete') })) {
    deleteDocument(id);
  }
};

const hasActiveFilters = computed(() => {
  return (filters.value.type !== undefined && filters.value.type !== 'all') ||
         (filters.value.is_published !== undefined && filters.value.is_published !== 'all');
});

watch(() => [filters.value.type, filters.value.is_published], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, type: 'all', is_published: 'all' };
  pageIndex.value = 1;
};

const handlePublish = async (id: number) => {
  if (await confirmDialog({ title: t('ui.confirm.title'), message: t('platform.legalDocuments.index.confirmPublish') })) {
    publishDocument(id);
  }
};

const getTypeName = (type: string): string => (te(`platform.legalDocuments.type.${type}`) ? t(`platform.legalDocuments.type.${type}`) : type);

const columns = computed<ColumnDef<LegalDocument>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('platform.legalDocuments.index.columns.number')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * filters.value.per_page + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'title',
    header: t('platform.legalDocuments.index.columns.title'),
  },
  {
    accessorKey: 'version',
    header: t('platform.legalDocuments.index.columns.version'),
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => row.original.version),
  },
  {
    accessorKey: 'type',
    header: t('platform.legalDocuments.index.columns.type'),
    cell: ({ row }) => h('span', getTypeName(row.original.type)),
  },
  {
    accessorKey: 'is_published',
    header: t('platform.legalDocuments.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_published ? 'success' : 'secondary' }, () => row.original.is_published ? t('platform.legalDocuments.index.active') : t('platform.legalDocuments.index.draft')),
  },
  {
    accessorKey: 'created_at',
    header: t('platform.legalDocuments.index.columns.createdAt'),
    cell: ({ row }) => h('span', formatDate(row.original.created_at)),
  },
  {
    id: 'actions',
    header: t('platform.legalDocuments.index.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('platform.legalDocuments.index.view'),
          onClick: () => handleView(row.original)
        }, () => h(Eye, { class: 'w-4 h-4' })),
        canUpdate.value && !row.original.is_published ? h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('platform.legalDocuments.index.edit'),
          onClick: () => router.push({ name: 'platform.legal-documents.edit', params: { id: row.original.id } })
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })) : null,
        canPublish.value && !row.original.is_published ? h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('platform.legalDocuments.index.publish'),
          onClick: () => handlePublish(row.original.id)
        }, () => h(Send, { class: 'w-4 h-4 text-blue-600' })) : null,
        canDelete.value && !row.original.is_published ? h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('platform.legalDocuments.index.delete'),
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' })) : null,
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

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="w-full sm:w-48">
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
        </div>
        <div class="w-full sm:w-48">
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
      :per-page="filters.per_page"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />

    <Dialog :open="isDetailOpen" @update:open="isDetailOpen = $event">
      <DialogContent class="max-w-2xl flex flex-col">
        <DialogHeader class="border-b pb-4">
          <div class="flex items-center gap-2">
            <Badge variant="outline">{{ selectedDocument?.version }}</Badge>
            <Badge :variant="selectedDocument?.is_published ? 'success' : 'secondary'">
              {{ selectedDocument?.is_published ? t('platform.legalDocuments.index.active') : t('platform.legalDocuments.index.draft') }}
            </Badge>
            <Badge variant="navy">{{ selectedDocument ? getTypeName(selectedDocument.type) : '' }}</Badge>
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

        <DialogFooter class="border-t pt-4 flex sm:justify-between items-center gap-2">
          <Button
            v-if="canPublish && selectedDocument && !selectedDocument.is_published"
            variant="outline"
            class="text-teal-600 hover:text-teal-700 hover:bg-teal-50"
            @click="handlePublishFromModal"
          >
            <UploadCloud class="w-4 h-4" />
            {{ t('platform.legalDocuments.index.publish') }}
          </Button>
          <div v-else />
          <Button variant="outline" @click="isDetailOpen = false">
            <X class="w-4 h-4" />
            {{ t('common.actions.close') }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
