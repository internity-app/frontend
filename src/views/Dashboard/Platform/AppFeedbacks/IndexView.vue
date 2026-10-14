<script setup lang="ts">
import { h, ref, computed, watch, watchEffect } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from '@/components/ui/dialog';
import {
  FormControl, FormField, FormItem, FormLabel, FormMessage
} from '@/components/ui/form';
import { useAppFeedbacksQuery, useAppFeedbackDetailQuery } from '@/hooks/Platform/AppFeedbacks/appFeedback.queries';
import { useUpdateAppFeedbackStatusMutation } from '@/hooks/Platform/AppFeedbacks/appFeedback.mutations';
import { MessageSquare, Eye, Send, Save, Loader2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { AppFeedback, AppFeedbackStatus } from '@/types/Platform/AppFeedbacks/appFeedback';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();

const canUpdate = computed(() => authStore.hasPermission('platform-app-feedbacks:update'));

const pageIndex = ref(1);
const filters = ref<{ page: number; per_page: number; search?: string; status?: string; category?: string; client_type?: string }>({
  page: 1,
  per_page: 10,
  search: '',
  status: 'all',
  category: 'all',
  client_type: 'all',
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page, per_page: filters.value.per_page };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.status && filters.value.status !== 'all') f.status = filters.value.status;
  if (filters.value.category && filters.value.category !== 'all') f.category = filters.value.category;
  if (filters.value.client_type && filters.value.client_type !== 'all') f.client_type = filters.value.client_type;
  return f;
});

const { data, isLoading } = useAppFeedbacksQuery(queryFilters);
const { mutate: updateStatus, isPending } = useUpdateAppFeedbackStatusMutation();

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

const getStatusLabel = (status: string): string => (te(`feedback.status.${status}`) ? t(`feedback.status.${status}`) : status);

const getStatusVariant = (status: string): BadgeVariants['variant'] => {
  switch (status) {
    case 'pending': return 'warning';
    case 'in_investigation': return 'teal';
    case 'resolved': return 'success';
    case 'rejected': return 'destructive';
    default: return 'outline';
  }
};

const getCategoryLabel = (category: string): string => (te(`feedback.category.${category}`) ? t(`feedback.category.${category}`) : category);

const isResponseModalOpen = ref(false);
const selectedFeedback = ref<AppFeedback | null>(null);

const formSchema = computed(() => toTypedSchema(z.object({
  status: z.enum(['pending', 'in_investigation', 'resolved', 'rejected'], { required_error: t('platform.appFeedbacks.index.statusRequired') }),
  admin_notes: z.string().optional(),
})));

const form = useForm({
  validationSchema: formSchema,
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

const columns = computed<ColumnDef<AppFeedback>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('platform.appFeedbacks.index.columns.number')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * filters.value.per_page + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'user.full_name',
    header: t('platform.appFeedbacks.index.columns.user'),
    cell: ({ row }) => h('span', row.original.user?.full_name || t('platform.appFeedbacks.anonymous')),
  },
  {
    accessorKey: 'category',
    header: t('platform.appFeedbacks.index.columns.category'),
    cell: ({ row }) => h('span', getCategoryLabel(row.original.category)),
  },
  {
    accessorKey: 'status',
    header: t('platform.appFeedbacks.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: getStatusVariant(row.original.status) }, () => getStatusLabel(row.original.status)),
  },
  {
    accessorKey: 'created_at',
    header: t('platform.appFeedbacks.index.columns.createdAt'),
    cell: ({ row }) => h('span', formatDate(row.original.created_at)),
  },
  {
    id: 'actions',
    header: t('platform.appFeedbacks.index.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('platform.appFeedbacks.index.viewDetail'),
          onClick: () => router.push({ name: 'platform.app-feedbacks.detail', params: { id: row.original.id } })
        }, () => h(Eye, { class: 'w-4 h-4' })),
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('platform.appFeedbacks.index.respond'),
          onClick: () => openResponseModal(row.original)
        }, () => h(Send, { class: 'w-4 h-4 text-blue-600' }))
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
    <PageHeader :title="t('platform.appFeedbacks.index.title')" :subtitle="t('platform.appFeedbacks.index.subtitle')"
      :icon="MessageSquare" />

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input v-model="filters.search" :placeholder="t('platform.appFeedbacks.index.searchPlaceholder')" class="w-full" />
        </div>
        <div class="w-full sm:w-48">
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
        </div>
        <div class="w-full sm:w-48">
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
        </div>
        <div class="w-full sm:w-48">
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
        </div>
      </div>
    </FilterContainer>

    <BaseTable :columns="columns" :data="data?.data?.data || []" :is-loading="isLoading" :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1" :total-data="data?.data?.meta?.total" :per-page="filters.per_page"
      :can-previous-page="pageIndex > 1" :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange" @update:per-page="handlePerPageChange" />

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
          <FormField name="status">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.appFeedbacks.index.dialog.statusLabel') }}</FormLabel>
              <Select :model-value="form.values.status"
                @update:model-value="form.setFieldValue('status', $event as AppFeedbackStatus)">
                <FormControl>
                  <SelectTrigger>
                    <SelectValue :placeholder="t('platform.appFeedbacks.index.dialog.statusPlaceholder')" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="pending">{{ t('feedback.status.pending') }}</SelectItem>
                  <SelectItem value="in_investigation">{{ t('feedback.status.in_investigation') }}</SelectItem>
                  <SelectItem value="resolved">{{ t('feedback.status.resolved') }}</SelectItem>
                  <SelectItem value="rejected">{{ t('feedback.status.rejected') }}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField name="admin_notes">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.appFeedbacks.adminNotes') }}</FormLabel>
              <FormControl>
                <Textarea
                  :model-value="form.values.admin_notes"
                  @update:model-value="form.setFieldValue('admin_notes', $event as string)"
                  :placeholder="t('platform.appFeedbacks.index.dialog.notesPlaceholder')"
                  rows="4"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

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

