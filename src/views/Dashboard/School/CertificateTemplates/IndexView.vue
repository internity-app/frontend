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
import { useCertificateTemplatesQuery } from '@/hooks/School/CertificateTemplates/certificateTemplate.queries';
import { useDeleteCertificateTemplateMutation, useActivateCertificateTemplateMutation, useDuplicateCertificateTemplateMutation } from '@/hooks/School/CertificateTemplates/certificateTemplate.mutations';
import { Award, CheckCircle2, CopyPlus, Edit, Plus, Trash2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { CertificateTemplate, CertificateTemplateFilters } from '@/types/School/CertificateTemplates/certificateTemplate';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('certificate-templates:create'));
const canUpdate = computed(() => authStore.hasPermission('certificate-templates:update'));
const canDelete = computed(() => authStore.hasPermission('certificate-templates:delete'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const filterStatus = ref<'all' | 'active' | 'inactive'>('all');
const debouncedSearch = useDebounce(search, 400);

const queryFilters = computed<CertificateTemplateFilters>(() => {
  const f: CertificateTemplateFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterStatus.value !== 'all') f.is_active = filterStatus.value === 'active';
  return f;
});

watch([debouncedSearch, filterStatus], resetPage);

const { data, isLoading } = useCertificateTemplatesQuery(queryFilters);
const { mutate: deleteTemplate } = useDeleteCertificateTemplateMutation();
const { mutate: activateTemplate } = useActivateCertificateTemplateMutation();
const { mutate: duplicateTemplate } = useDuplicateCertificateTemplateMutation();

const hasActiveFilters = computed(() => search.value.trim() !== '' || filterStatus.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  filterStatus.value = 'all';
  resetPage();
};

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolCertificateTemplates.index.deleteMessage') }, () => deleteTemplate(id));
};

const handleActivate = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolCertificateTemplates.index.activateMessage') }, () => activateTemplate(id));
};

const columns = computed<ColumnDef<CertificateTemplate>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolCertificateTemplates.index.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    accessorKey: 'title',
    header: t('schoolCertificateTemplates.index.columns.title'),
    cell: ({ row }) => h('div', [
      h('div', { class: 'font-medium' }, row.original.title),
      row.original.description ? h('div', { class: 'text-xs text-muted-foreground' }, row.original.description) : null,
    ]),
  },
  {
    id: 'canvas',
    header: t('schoolCertificateTemplates.index.columns.canvas'),
    cell: ({ row }) => h('div', [
      h('div', `${row.original.paper_size} · ${t(`schoolCertificateTemplates.form.orientations.${row.original.orientation}`)}`),
      h('div', { class: 'text-xs text-muted-foreground' }, `${row.original.canvas_width} x ${row.original.canvas_height}`),
    ]),
  },
  {
    accessorKey: 'is_active',
    header: t('schoolCertificateTemplates.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => t(`schoolCertificateTemplates.status.${row.original.is_active ? 'active' : 'inactive'}`)),
  },
  {
    id: 'created_by',
    header: t('schoolCertificateTemplates.index.columns.createdBy'),
    cell: ({ row }) => h('span', row.original.created_by_user?.full_name ?? '-'),
  },
  {
    accessorKey: 'updated_at',
    header: t('schoolCertificateTemplates.index.columns.updatedAt'),
    cell: ({ row }) => h('span', formatDateTime(row.original.updated_at)),
  },
  {
    id: 'actions',
    header: t('schoolCertificateTemplates.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && !row.original.is_active && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('schoolCertificateTemplates.index.activate'),
        onClick: () => handleActivate(row.original.id)
      }, () => h(CheckCircle2, { class: 'w-4 h-4 text-teal-600' })),
      canCreate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('schoolCertificateTemplates.index.duplicate'),
        onClick: () => duplicateTemplate(row.original.id)
      }, () => h(CopyPlus, { class: 'w-4 h-4 text-slate-600' })),
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('schoolCertificateTemplates.index.edit'),
        onClick: () => router.push({ name: 'school.certificate-templates.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
      canDelete.value && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: t('schoolCertificateTemplates.index.delete'),
        onClick: () => handleDelete(row.original.id)
      }, () => h(Trash2, { class: 'w-4 h-4' }))
    ]),
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolCertificateTemplates.index.title')"
      :subtitle="t('schoolCertificateTemplates.index.subtitle')"
      :icon="Award"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.certificate-templates.create' })">
          <Plus class="w-4 h-4" />
          {{ t('schoolCertificateTemplates.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input v-model="search" :placeholder="t('schoolCertificateTemplates.index.searchPlaceholder')" class="w-full" />
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filterStatus">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolCertificateTemplates.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolCertificateTemplates.index.allStatuses') }}</SelectItem>
              <SelectItem value="active">{{ t('schoolCertificateTemplates.status.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('schoolCertificateTemplates.status.inactive') }}</SelectItem>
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
