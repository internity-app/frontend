<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import { confirmDialog } from '@/lib/confirm';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStudentDocumentationsQuery } from '@/hooks/Student/Documentations/documentation.queries';
import { useDeleteStudentDocumentationMutation } from '@/hooks/Student/Documentations/documentation.mutations';
import { Images, Image as ImageIcon, Plus, Edit, Trash2, Download, FileText, Camera, Presentation, CalendarDays } from 'lucide-vue-next';
import type { Component } from 'vue';
import type { BadgeVariants } from '@/components/ui/badge';
import type { ColumnDef } from '@tanstack/vue-table';
import {
  DOCUMENTATION_CATEGORY_OPTIONS,
  DOCUMENTATION_IMAGE_EXTENSIONS,
} from '@/types/Student/Documentations/documentation';
import type { Documentation, DocumentationCategory, DocumentationFilters } from '@/types/Student/Documentations/documentation';

const CATEGORY_BADGE: Record<DocumentationCategory, { variant: BadgeVariants['variant']; icon: Component }> = {
  Activity: { variant: 'teal', icon: Camera },
  Presentation: { variant: 'navy', icon: Presentation },
  Event: { variant: 'warning', icon: CalendarDays },
  Report: { variant: 'success', icon: FileText },
};

const { t, te } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const isStudent = computed(() => authStore.hasRoleType('Student'));
const canCreate = computed(() => authStore.hasPermission('documentations:create'));
const canUpdate = computed(() => authStore.hasPermission('documentations:update'));
const canDelete = computed(() => authStore.hasPermission('documentations:delete'));

const pageIndex = ref(1);
const perPage = ref(10);
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const category = ref<DocumentationCategory | undefined>(undefined);

const queryFilters = computed<DocumentationFilters>(() => {
  const f: DocumentationFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (category.value) f.category = category.value;
  return f;
});

const { data, isLoading } = useStudentDocumentationsQuery(queryFilters);
const { mutate: deleteDocumentation, isPending: isDeleting } = useDeleteStudentDocumentationMutation();

const hasActiveFilters = computed(() => search.value.trim() !== '' || category.value !== undefined);

const resetPage = () => {
  pageIndex.value = 1;
};

watch(debouncedSearch, resetPage);

const handleResetFilters = () => {
  search.value = '';
  category.value = undefined;
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const handleDelete = async (documentation: Documentation) => {
  const confirmed = await confirmDialog({
    title: t('studentJournal.documentations.index.deleteTitle'),
    message: t('studentJournal.documentations.index.deleteMessage', { title: documentation.title })
  });
  if (confirmed) deleteDocumentation(documentation.id);
};

const isImage = (documentation: Documentation) => {
  const extension = documentation.attachment?.file_name?.split('.').pop()?.toLowerCase() ?? '';
  return DOCUMENTATION_IMAGE_EXTENSIONS.includes(extension);
};

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const imageDocumentations = computed(() => (data.value?.data?.data ?? []).filter((documentation) => isImage(documentation) && documentation.attachment));

const openImage = (documentation: Documentation) => {
  const list = imageDocumentations.value;
  showPreview(
    list.map((item) => ({ url: item.attachment?.file_path ?? '', title: item.title })),
    list.findIndex((item) => item.id === documentation.id),
  );
};

const categoryLabel = (value: DocumentationCategory): string => {
  const key = `studentJournal.documentations.category.${value}`;
  return te(key) ? t(key) : value;
};

const columns = computed<ColumnDef<Documentation>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('studentJournal.documentations.index.columns.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'preview',
    header: t('studentJournal.documentations.index.columns.file'),
    cell: ({ row }) => isImage(row.original) && row.original.attachment
      ? h('button', { type: 'button', title: row.original.title, class: 'cursor-pointer', onClick: () => openImage(row.original) }, [
        h('img', { src: row.original.attachment.file_path, alt: row.original.title, class: 'h-12 w-12 rounded-md border border-slate-200 object-cover' }),
      ])
      : h('div', { class: 'flex h-12 w-12 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-400' }, [h(FileText, { class: 'w-5 h-5' })]),
  },
  {
    id: 'title',
    header: t('studentJournal.documentations.index.columns.title'),
    cell: ({ row }) => h('div', { class: 'flex flex-col max-w-sm' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.title),
      h('span', { class: 'text-xs text-slate-500 line-clamp-2' }, row.original.description || ''),
    ]),
  },
  ...(isStudent.value ? [] : [{
    id: 'student',
    header: t('studentJournal.documentations.index.columns.student'),
    cell: ({ row }: { row: { original: Documentation } }) => h('span', { class: 'text-sm text-slate-700' }, row.original.student_name || '-'),
  } satisfies ColumnDef<Documentation>]),
  {
    id: 'category',
    header: t('studentJournal.documentations.index.columns.category'),
    cell: ({ row }) => {
      const badge = CATEGORY_BADGE[row.original.category];
      const label = categoryLabel(row.original.category);
      if (!badge) return h(Badge, { variant: 'secondary', class: 'px-2.5 py-1' }, () => label);
      return h(Badge, { variant: badge.variant, class: 'gap-1.5 px-2.5 py-1' }, () => [
        h(badge.icon, { class: 'w-3.5 h-3.5' }),
        label,
      ]);
    },
  },
  {
    id: 'created_at',
    header: t('studentJournal.documentations.index.columns.uploaded'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600 whitespace-nowrap' }, formatDate(row.original.created_at)),
  },
  {
    id: 'actions',
    header: t('studentJournal.documentations.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      row.original.attachment && (isImage(row.original)
        ? h(Button, {
          variant: 'outline', size: 'icon', title: t('studentJournal.documentations.index.actions.viewPhoto'),
          onClick: () => openImage(row.original)
        }, () => h(ImageIcon, { class: 'w-4 h-4 text-teal-600' }))
        : h(Button, {
          variant: 'outline', size: 'icon', title: t('studentJournal.documentations.index.actions.openFile'),
          onClick: () => window.open(row.original.attachment?.file_path, '_blank', 'noopener')
        }, () => h(Download, { class: 'w-4 h-4 text-slate-600' }))),
      canUpdate.value && h(Button, {
        variant: 'outline', size: 'icon', title: t('studentJournal.documentations.index.actions.edit'),
        onClick: () => router.push({ name: 'student.documentations.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
      canDelete.value && h(Button, {
        variant: 'destructive', size: 'icon', title: t('studentJournal.documentations.index.actions.delete'), disabled: isDeleting.value,
        onClick: () => handleDelete(row.original)
      }, () => h(Trash2, { class: 'w-4 h-4' })),
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('studentJournal.documentations.index.title')"
      :subtitle="t('studentJournal.documentations.index.subtitle')"
      :icon="Images"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'student.documentations.create' })">
          <Plus class="w-4 h-4" /> {{ t('studentJournal.documentations.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <Input v-model="search" :placeholder="t('studentJournal.documentations.index.search')" class="w-full" />

        <Select
          :model-value="category ?? 'all'"
          @update:model-value="(v) => { category = v === 'all' ? undefined : (v as DocumentationCategory); resetPage(); }"
        >
          <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentJournal.documentations.index.categoryPlaceholder')" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('studentJournal.documentations.index.allCategories') }}</SelectItem>
            <SelectItem v-for="c in DOCUMENTATION_CATEGORY_OPTIONS" :key="c" :value="c">{{ categoryLabel(c) }}</SelectItem>
          </SelectContent>
        </Select>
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
      @update:page-index="(val: number) => pageIndex = val"
      @update:per-page="handlePerPageChange"
    />

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>
