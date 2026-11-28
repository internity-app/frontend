<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useUserAppFeedbacksQuery } from '@/hooks/AppFeedbacks/appFeedback.queries';
import { formatDate } from '@/lib/date';
import { MessageSquare, Plus, Eye } from '@lucide/vue';
import { APP_FEEDBACK_STATUS_VARIANTS } from '@/types/AppFeedbacks/appFeedback';
import type { AppFeedback, AppFeedbackFilters } from '@/types/AppFeedbacks/appFeedback';

const router = useRouter();
const { t, te } = useI18n();
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filters = ref<AppFeedbackFilters>({
  search: '', status: 'all', category: 'all', client_type: 'all'
});

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

const queryFilters = computed<AppFeedbackFilters>(() => {
  const f: AppFeedbackFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.status && filters.value.status !== 'all') f.status = filters.value.status;
  if (filters.value.category && filters.value.category !== 'all') f.category = filters.value.category;
  if (filters.value.client_type && filters.value.client_type !== 'all') f.client_type = filters.value.client_type;
  return f;
});

const { data, isLoading } = useUserAppFeedbacksQuery(queryFilters);
const items = computed<AppFeedback[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
         (filters.value.status !== undefined && filters.value.status !== 'all') ||
         (filters.value.category !== undefined && filters.value.category !== 'all') ||
         (filters.value.client_type !== undefined && filters.value.client_type !== 'all');
});

watch(() => [debouncedSearch.value, filters.value.status, filters.value.category, filters.value.client_type], resetPage);

const handleResetFilters = () => {
  filters.value = { search: '', status: 'all', category: 'all', client_type: 'all' };
  resetPagination();
};

const getStatusLabel = (status: string): string => (te(`feedback.status.${status}`) ? t(`feedback.status.${status}`) : status);
const getCategoryLabel = (category: string): string => (te(`feedback.category.${category}`) ? t(`feedback.category.${category}`) : category);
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="filters.search"
            :placeholder="t('feedback.index.searchPlaceholder')"
          />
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
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('feedback.index.columns.number') }}</TableHead>
              <TableHead>{{ t('feedback.index.columns.title') }}</TableHead>
              <TableHead>{{ t('feedback.index.columns.category') }}</TableHead>
              <TableHead>{{ t('feedback.index.columns.status') }}</TableHead>
              <TableHead>{{ t('feedback.index.columns.createdAt') }}</TableHead>
              <TableHead>{{ t('feedback.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>{{ row.title ?? t('feedback.untitled') }}</TableCell>
                <TableCell>{{ getCategoryLabel(row.category) }}</TableCell>
                <TableCell>
                  <Badge :variant="APP_FEEDBACK_STATUS_VARIANTS[row.status] ?? 'outline'">
                    {{ getStatusLabel(row.status) }}
                  </Badge>
                </TableCell>
                <TableCell>{{ formatDate(row.created_at) }}</TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('feedback.index.detail')"
                      @click="router.push({ name: 'app-feedbacks.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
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
