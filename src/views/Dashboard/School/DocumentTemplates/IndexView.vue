<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { formatDateTime } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDocumentTemplatesQuery } from '@/hooks/School/DocumentTemplates/documentTemplate.queries';
import { useDeleteDocumentTemplateMutation } from '@/hooks/School/DocumentTemplates/documentTemplate.mutations';
import { DOCUMENT_TEMPLATE_TYPE_OPTIONS } from '@/types/School/DocumentTemplates/documentTemplate';
import { FileText, Plus, Trash2, Edit } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { DocumentTemplate, DocumentTemplateFilters, DocumentTemplateType } from '@/types/School/DocumentTemplates/documentTemplate';

const { t, te } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('document-templates:create') || authStore.hasPermission('school-profile:update'));
const canUpdate = computed(() => authStore.hasPermission('document-templates:update') || authStore.hasPermission('school-profile:update'));
const canDelete = computed(() => authStore.hasPermission('document-templates:delete'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const filterType = ref<'all' | DocumentTemplateType>('all');
const filterStatus = ref<'all' | 'active' | 'inactive'>('all');
const debouncedSearch = useDebounce(search, 400);

const TYPE_BADGE_VARIANT: Record<DocumentTemplateType, 'navy' | 'teal' | 'secondary'> = { mou: 'navy', proposal: 'teal', letterhead: 'secondary' };

const typeLabel = (type: string) => (te(`schoolDocuments.templates.type.${type}`) ? t(`schoolDocuments.templates.type.${type}`) : type);

const queryFilters = computed<DocumentTemplateFilters>(() => {
  const f: DocumentTemplateFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterType.value !== 'all') f.type = filterType.value;
  if (filterStatus.value !== 'all') f.is_active = filterStatus.value === 'active';
  return f;
});

watch([debouncedSearch, filterType, filterStatus], resetPage);

const { data, isLoading } = useDocumentTemplatesQuery(queryFilters);
const { mutate: deleteTemplate } = useDeleteDocumentTemplateMutation();

const hasActiveFilters = computed(() => search.value.trim() !== '' || filterType.value !== 'all' || filterStatus.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  filterType.value = 'all';
  filterStatus.value = 'all';
  resetPage();
};

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolDocuments.templates.index.deleteMessage') }, () => deleteTemplate(id));
};

const columns = computed<ColumnDef<DocumentTemplate>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolDocuments.templates.index.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    accessorKey: 'title',
    header: t('schoolDocuments.templates.index.columns.title'),
    cell: ({ row }) => h('div', [
      h('div', { class: 'font-medium' }, row.original.title),
      row.original.description ? h('div', { class: 'text-xs text-muted-foreground' }, row.original.description) : null,
    ]),
  },
  {
    accessorKey: 'type',
    header: t('schoolDocuments.templates.index.columns.type'),
    cell: ({ row }) => h(Badge, { variant: TYPE_BADGE_VARIANT[row.original.type] }, () => typeLabel(row.original.type)),
  },
  {
    accessorKey: 'is_active',
    header: t('schoolDocuments.templates.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => t(`schoolDocuments.templates.status.${row.original.is_active ? 'active' : 'inactive'}`)),
  },
  {
    id: 'created_by',
    header: t('schoolDocuments.templates.index.columns.createdBy'),
    cell: ({ row }) => h('span', row.original.created_by_user?.full_name ?? '-'),
  },
  {
    accessorKey: 'updated_at',
    header: t('schoolDocuments.templates.index.columns.updatedAt'),
    cell: ({ row }) => h('span', formatDateTime(row.original.updated_at)),
  },
  {
    id: 'actions',
    header: t('schoolDocuments.templates.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('schoolDocuments.templates.index.edit'),
        onClick: () => router.push({ name: 'school.document-templates.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
      canDelete.value && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: t('schoolDocuments.templates.index.delete'),
        onClick: () => handleDelete(row.original.id)
      }, () => h(Trash2, { class: 'w-4 h-4' }))
    ]),
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolDocuments.templates.index.title')"
      :subtitle="t('schoolDocuments.templates.index.subtitle')"
      :icon="FileText"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.document-templates.create' })">
          <Plus class="w-4 h-4" />
          {{ t('schoolDocuments.templates.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input v-model="search" :placeholder="t('schoolDocuments.templates.index.searchPlaceholder')" class="w-full" />
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filterType">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolDocuments.templates.index.typePlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolDocuments.templates.index.allTypes') }}</SelectItem>
              <SelectItem v-for="type in DOCUMENT_TEMPLATE_TYPE_OPTIONS" :key="type" :value="type">{{ typeLabel(type) }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filterStatus">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolDocuments.templates.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolDocuments.templates.index.allStatuses') }}</SelectItem>
              <SelectItem value="active">{{ t('schoolDocuments.templates.status.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('schoolDocuments.templates.status.inactive') }}</SelectItem>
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
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
