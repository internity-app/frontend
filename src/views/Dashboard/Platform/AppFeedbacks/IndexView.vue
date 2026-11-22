<script setup lang="ts">
import { ref, computed, watch, watchEffect } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useAppFeedbacksQuery, useAppFeedbackDetailQuery } from '@/hooks/Platform/AppFeedbacks/appFeedback.queries';
import { useUpdateAppFeedbackStatusMutation } from '@/hooks/Platform/AppFeedbacks/appFeedback.mutations';
import { MessageSquare, Eye, Send, Save, Loader2 } from '@lucide/vue';
import { APP_FEEDBACK_STATUS_VARIANTS } from '@/types/AppFeedbacks/appFeedback';
import type { AppFeedback, AppFeedbackStatus } from '@/types/Platform/AppFeedbacks/appFeedback';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();

const canUpdate = computed(() => authStore.hasPermission('platform-app-feedbacks:update'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();
const filters = ref<{ search?: string; status?: string; category?: string; client_type?: string }>({
  search: '',
  status: 'all',
  category: 'all',
  client_type: 'all',
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: pageIndex.value, per_page: perPage.value };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.status && filters.value.status !== 'all') f.status = filters.value.status;
  if (filters.value.category && filters.value.category !== 'all') f.category = filters.value.category;
  if (filters.value.client_type && filters.value.client_type !== 'all') f.client_type = filters.value.client_type;
  return f;
});

const { data, isLoading } = useAppFeedbacksQuery(queryFilters);
const { mutate: updateStatus, isPending } = useUpdateAppFeedbackStatusMutation();
const items = computed<AppFeedback[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    (filters.value.status !== undefined && filters.value.status !== 'all') ||
    (filters.value.category !== undefined && filters.value.category !== 'all') ||
    (filters.value.client_type !== undefined && filters.value.client_type !== 'all');
});

watch(() => [filters.value.search, filters.value.status, filters.value.category, filters.value.client_type], resetPage);

const handleResetFilters = () => {
  filters.value = { search: '', status: 'all', category: 'all', client_type: 'all' };
  resetPagination();
};

const getStatusLabel = (status: string): string => (te(`feedback.status.${status}`) ? t(`feedback.status.${status}`) : status);

const getCategoryLabel = (category: string): string => (te(`feedback.category.${category}`) ? t(`feedback.category.${category}`) : category);

const isResponseModalOpen = ref(false);
const selectedFeedback = ref<AppFeedback | null>(null);

const formSchema = computed(() => z.object({
  status: z.enum(['pending', 'in_investigation', 'resolved', 'rejected'], { required_error: t('platform.appFeedbacks.index.statusRequired') }),
  admin_notes: z.string().optional(),
}));

const form = useZodForm({
  schema: formSchema,
  initialValues: {
    status: undefined,
    admin_notes: '',
  },
});

const openResponseModal = (feedback: AppFeedback) => {
  selectedFeedback.value = feedback;
  selectedId.value = feedback.id;
  isPrefilled.value = false;
  isResponseModalOpen.value = true;
};

const selectedId = ref<number | null>(null);
const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail } = useAppFeedbackDetailQuery(selectedId);
const isLoadingDetail = computed(() => selectedId.value !== null && !isPrefilled.value);
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== selectedId.value) return;
  form.resetForm({ values: { status: item.status as AppFeedbackStatus, admin_notes: item.admin_notes || '' } });
  isPrefilled.value = true;
});

const onModalSubmit = form.handleSubmit((values) => {
  if (!selectedFeedback.value) return;
  updateStatus({
    id: selectedFeedback.value.id.toString(),
    payload: {
      status: values.status as AppFeedbackStatus,
      admin_notes: values.admin_notes,
    }
  }, {
    onSuccess: () => {
      isResponseModalOpen.value = false;
      selectedFeedback.value = null;
    }
  });
});
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="t('platform.appFeedbacks.index.title')" :subtitle="t('platform.appFeedbacks.index.subtitle')"
      :icon="MessageSquare" />

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input v-model="filters.search" :placeholder="t('platform.appFeedbacks.index.searchPlaceholder')" />
          <Select v-model="filters.category">
            <SelectTrigger>
              <SelectValue :placeholder="t('platform.appFeedbacks.index.allCategories')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('platform.appFeedbacks.index.allCategories') }}</SelectItem>
              <SelectItem value="bug">{{ t('feedback.category.bug') }}</SelectItem>
              <SelectItem value="suggestion">{{ t('feedback.category.suggestion') }}</SelectItem>
              <SelectItem value="other">{{ t('feedback.category.other') }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="filters.status">
            <SelectTrigger>
              <SelectValue :placeholder="t('platform.appFeedbacks.index.allStatuses')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('platform.appFeedbacks.index.allStatuses') }}</SelectItem>
              <SelectItem value="pending">{{ t('feedback.status.pending') }}</SelectItem>
              <SelectItem value="in_investigation">{{ t('feedback.status.in_investigation') }}</SelectItem>
              <SelectItem value="resolved">{{ t('feedback.status.resolved') }}</SelectItem>
              <SelectItem value="rejected">{{ t('feedback.status.rejected') }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="filters.client_type">
            <SelectTrigger>
              <SelectValue :placeholder="t('platform.appFeedbacks.index.allClients')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('platform.appFeedbacks.index.allClients') }}</SelectItem>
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
              <TableHead class="text-center">{{ t('platform.appFeedbacks.index.columns.number') }}</TableHead>
              <TableHead>{{ t('platform.appFeedbacks.index.columns.user') }}</TableHead>
              <TableHead>{{ t('platform.appFeedbacks.index.columns.category') }}</TableHead>
              <TableHead>{{ t('platform.appFeedbacks.index.columns.status') }}</TableHead>
              <TableHead>{{ t('platform.appFeedbacks.index.columns.createdAt') }}</TableHead>
              <TableHead>{{ t('platform.appFeedbacks.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>{{ row.user?.full_name || t('platform.appFeedbacks.anonymous') }}</TableCell>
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
                      :title="t('platform.appFeedbacks.index.viewDetail')"
                      @click="router.push({ name: 'platform.app-feedbacks.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('platform.appFeedbacks.index.respond')"
                      @click="openResponseModal(row)"
                    >
                      <Send class="w-4 h-4 text-blue-600" />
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

    <Dialog :open="isResponseModalOpen" @update:open="isResponseModalOpen = $event">
      <DialogContent class="overflow-x-hidden wrap-break-words">
        <DialogHeader>
          <DialogTitle>{{ t('platform.appFeedbacks.index.dialog.title') }}</DialogTitle>
          <DialogDescription>
            {{ t('platform.appFeedbacks.index.dialog.description') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-600" /></div>
        <form v-else @submit.prevent="onModalSubmit" class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>{{ t('platform.appFeedbacks.index.dialog.statusLabel') }}</Label>
            <Select
              :model-value="form.values.status"
              @update:model-value="(val) => (form.values.status = val as AppFeedbackStatus)"
            >
              <SelectTrigger>
                <SelectValue :placeholder="t('platform.appFeedbacks.index.dialog.statusPlaceholder')" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">{{ t('feedback.status.pending') }}</SelectItem>
                <SelectItem value="in_investigation">{{ t('feedback.status.in_investigation') }}</SelectItem>
                <SelectItem value="resolved">{{ t('feedback.status.resolved') }}</SelectItem>
                <SelectItem value="rejected">{{ t('feedback.status.rejected') }}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2">
            <Label>{{ t('platform.appFeedbacks.adminNotes') }}</Label>
            <Textarea
              v-model="form.values.admin_notes"
              :placeholder="t('platform.appFeedbacks.index.dialog.notesPlaceholder')"
              rows="4"
            />
          </div>

          <div class="flex justify-end pt-4">
            <Button type="submit" variant="navy" :disabled="isPending">
              <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" />
              {{ t('platform.appFeedbacks.index.dialog.submit') }}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>

