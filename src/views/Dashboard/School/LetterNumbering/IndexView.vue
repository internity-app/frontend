<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { formatDate } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLetterNumberingFormatsQuery } from '@/hooks/School/LetterNumbering/letterNumbering.queries';
import { useDeleteLetterNumberingFormatMutation } from '@/hooks/School/LetterNumbering/letterNumbering.mutations';
import { LETTER_DOCUMENT_TYPES } from '@/types/School/LetterNumbering/letterNumbering';
import { Hash, Plus, Trash2, Edit } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { LetterDocumentType, LetterNumberingFormat, LetterNumberingFormatFilters } from '@/types/School/LetterNumbering/letterNumbering';

const { t, te } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('letter-numbering-formats:create') || authStore.hasPermission('letter-numbering-formats:update'));
const canDelete = computed(() => authStore.hasPermission('letter-numbering-formats:delete'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const filterType = ref<'all' | LetterDocumentType>('all');
const filterStatus = ref<'all' | 'active' | 'inactive'>('all');
const debouncedSearch = useDebounce(search, 400);

const typeLabel = (type: string) => (te(`schoolLetterNumbering.type.${type}`) ? t(`schoolLetterNumbering.type.${type}`) : type);
const periodLabel = (period: string) => (te(`schoolLetterNumbering.resetPeriod.${period}`) ? t(`schoolLetterNumbering.resetPeriod.${period}`) : period);

const queryFilters = computed<LetterNumberingFormatFilters>(() => {
  const f: LetterNumberingFormatFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterType.value !== 'all') f.document_type = filterType.value;
  if (filterStatus.value !== 'all') f.is_active = filterStatus.value === 'active';
  return f;
});

watch([debouncedSearch, filterType, filterStatus], resetPage);

const { data, isLoading } = useLetterNumberingFormatsQuery(queryFilters);
const { mutate: deleteFormat } = useDeleteLetterNumberingFormatMutation();

const hasActiveFilters = computed(() => search.value.trim() !== '' || filterType.value !== 'all' || filterStatus.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  filterType.value = 'all';
  filterStatus.value = 'all';
  resetPage();
};

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolLetterNumbering.index.deleteMessage') }, () => deleteFormat(id));
};

const columns = computed<ColumnDef<LetterNumberingFormat>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolLetterNumbering.index.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    accessorKey: 'name',
    header: t('schoolLetterNumbering.index.columns.name'),
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.name),
  },
  {
    accessorKey: 'document_type',
    header: t('schoolLetterNumbering.index.columns.type'),
    cell: ({ row }) => h(Badge, { variant: 'secondary' }, () => typeLabel(row.original.document_type)),
  },
  {
    accessorKey: 'format_pattern',
    header: t('schoolLetterNumbering.index.columns.pattern'),
    cell: ({ row }) => h('code', { class: 'text-xs' }, row.original.format_pattern),
  },
  {
    accessorKey: 'counter_reset_period',
    header: t('schoolLetterNumbering.index.columns.resetPeriod'),
    cell: ({ row }) => h('span', periodLabel(row.original.counter_reset_period)),
  },
  {
    accessorKey: 'current_counter',
    header: t('schoolLetterNumbering.index.columns.counter'),
    cell: ({ row }) => h('span', row.original.current_counter),
  },
  {
    accessorKey: 'last_issued_date',
    header: t('schoolLetterNumbering.index.columns.lastIssued'),
    cell: ({ row }) => h('span', row.original.last_issued_date ? formatDate(row.original.last_issued_date) : '-'),
  },
  {
    accessorKey: 'is_active',
    header: t('schoolLetterNumbering.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => t(`schoolLetterNumbering.status.${row.original.is_active ? 'active' : 'inactive'}`)),
  },
  {
    id: 'actions',
    header: t('schoolLetterNumbering.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canCreate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('schoolLetterNumbering.index.edit'),
        onClick: () => router.push({ name: 'school.letter-numbering-formats.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
      canDelete.value && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: t('schoolLetterNumbering.index.delete'),
        onClick: () => handleDelete(row.original.id)
      }, () => h(Trash2, { class: 'w-4 h-4' }))
    ]),
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolLetterNumbering.index.title')"
      :subtitle="t('schoolLetterNumbering.index.subtitle')"
      :icon="Hash"
    >
      <template #action>
        <Button v-if="canCreate" variant="teal" @click="router.push({ name: 'school.letter-numbering-formats.create' })">
          <Plus class="w-4 h-4" />
          {{ t('schoolLetterNumbering.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input v-model="search" :placeholder="t('schoolLetterNumbering.index.searchPlaceholder')" class="w-full" />
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filterType">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolLetterNumbering.index.typePlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolLetterNumbering.index.allTypes') }}</SelectItem>
              <SelectItem v-for="type in LETTER_DOCUMENT_TYPES" :key="type" :value="type">{{ typeLabel(type) }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filterStatus">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolLetterNumbering.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolLetterNumbering.index.allStatuses') }}</SelectItem>
              <SelectItem value="active">{{ t('schoolLetterNumbering.status.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('schoolLetterNumbering.status.inactive') }}</SelectItem>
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
