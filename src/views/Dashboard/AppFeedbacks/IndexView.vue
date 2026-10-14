<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { useUserAppFeedbacksQuery } from '@/hooks/AppFeedbacks/appFeedback.queries';
import { formatDate } from '@/lib/date';
import { MessageSquare, Plus, Eye } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { AppFeedback, AppFeedbackFilters } from '@/types/AppFeedbacks/appFeedback';

const router = useRouter();
const { t, te } = useI18n();
const pageIndex = ref(1);

const filters = ref<AppFeedbackFilters>({
  page: 1, per_page: 10, search: '', status: 'all', category: 'all', client_type: 'all'
});

const queryFilters = computed<AppFeedbackFilters>(() => {
  const f: AppFeedbackFilters = { page: filters.value.page, per_page: filters.value.per_page };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.status && filters.value.status !== 'all') f.status = filters.value.status;
  if (filters.value.category && filters.value.category !== 'all') f.category = filters.value.category;
  if (filters.value.client_type && filters.value.client_type !== 'all') f.client_type = filters.value.client_type;
  return f;
});

const { data, isLoading } = useUserAppFeedbacksQuery(queryFilters);

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
         (filters.value.status !== undefined && filters.value.status !== 'all') ||
         (filters.value.category !== undefined && filters.value.category !== 'all') ||
         (filters.value.client_type !== undefined && filters.value.client_type !== 'all');
});

watch(() => [filters.value.search, filters.value.status, filters.value.category, filters.value.client_type], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '', status: 'all', category: 'all', client_type: 'all' };
  pageIndex.value = 1;
};

const getStatusVariant = (s: string): BadgeVariants['variant'] => {
  switch (s) {
    case 'pending': return 'warning';
    case 'in_investigation': return 'teal';
    case 'resolved': return 'success';
    case 'rejected': return 'destructive';
    default: return 'outline';
  }
};

const getStatusLabel = (status: string): string => (te(`feedback.status.${status}`) ? t(`feedback.status.${status}`) : status);
const getCategoryLabel = (category: string): string => (te(`feedback.category.${category}`) ? t(`feedback.category.${category}`) : category);

const columns = computed<ColumnDef<AppFeedback>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('feedback.index.columns.number')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page ?? 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'title',
    header: t('feedback.index.columns.title'),
  },
  {
    accessorKey: 'category',
    header: t('feedback.index.columns.category'),
    cell: ({ row }) => h('span', getCategoryLabel(row.original.category)),
  },
  {
    accessorKey: 'status',
    header: t('feedback.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: getStatusVariant(row.original.status) }, () => getStatusLabel(row.original.status)),
  },
  {
    accessorKey: 'created_at',
    header: t('feedback.index.columns.createdAt'),
    cell: ({ row }) => h('span', formatDate(row.original.created_at)),
  },
  {
    id: 'actions',
    header: t('feedback.index.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('feedback.index.detail'),
          onClick: () => router.push({ name: 'app-feedbacks.detail', params: { id: row.original.id } })
        }, () => h(Eye, { class: 'w-4 h-4' }))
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
      :title="t('feedback.index.title')"
      :subtitle="t('feedback.index.subtitle')"
      :icon="MessageSquare"
    >
      <template #action>
        <Button variant="navy" @click="router.push({ name: 'app-feedbacks.create' })">
          <Plus class="w-4 h-4" />
          {{ t('feedback.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input
            v-model="filters.search"
            :placeholder="t('feedback.index.searchPlaceholder')"
            class="w-full"
          />
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filters.category">
            <SelectTrigger>
              <SelectValue :placeholder="t('feedback.index.allCategories')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('feedback.index.allCategories') }}</SelectItem>
              <SelectItem value="bug">{{ t('feedback.category.bug') }}</SelectItem>
              <SelectItem value="suggestion">{{ t('feedback.category.suggestion') }}</SelectItem>
              <SelectItem value="other">{{ t('feedback.category.other') }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filters.status">
            <SelectTrigger>
              <SelectValue :placeholder="t('feedback.index.allStatuses')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('feedback.index.allStatuses') }}</SelectItem>
              <SelectItem value="pending">{{ t('feedback.status.pending') }}</SelectItem>
              <SelectItem value="in_investigation">{{ t('feedback.status.in_investigation') }}</SelectItem>
              <SelectItem value="resolved">{{ t('feedback.status.resolved') }}</SelectItem>
              <SelectItem value="rejected">{{ t('feedback.status.rejected') }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filters.client_type">
            <SelectTrigger>
              <SelectValue :placeholder="t('feedback.index.allClients')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('feedback.index.allClients') }}</SelectItem>
              <SelectItem value="web">{{ t('feedback.client.web') }}</SelectItem>
              <SelectItem value="mobile">{{ t('feedback.client.mobile') }}</SelectItem>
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
  </div>
</template>
