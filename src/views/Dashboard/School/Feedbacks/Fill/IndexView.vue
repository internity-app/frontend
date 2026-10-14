<script setup lang="ts">
import { h, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useFillableFeedbacksQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { PenLine } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Feedback } from '@/types/School/Feedbacks/feedback';

const { t, te } = useI18n();
const router = useRouter();

const targetRoleLabel = (role: string) => (te(`schoolFeedback.feedbacks.targetRole.${role}`) ? t(`schoolFeedback.feedbacks.targetRole.${role}`) : role);
const authStore = useAuthStore();

/**
 * School\FeedbackResponseController::index & ::store memakai `feedbacks:read`;
 * submit hanya diterima dari Guru Pembimbing (FeedbackResponseService cek relasi schoolSupervisor).
 */
const canFill = computed(() => authStore.hasPermission('feedbacks:read') && authStore.isSchoolSupervisor);

const { data, isLoading } = useFillableFeedbacksQuery();
const rows = computed(() => data.value?.data ?? []);

const columns = computed<ColumnDef<Feedback>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolFeedback.common.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    accessorKey: 'title',
    header: t('schoolFeedback.feedbacks.index.columns.title'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.title),
  },
  {
    accessorKey: 'target_role',
    header: t('schoolFeedback.feedbacks.index.columns.target'),
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => targetRoleLabel(row.original.target_role)),
  },
  {
    id: 'questions',
    header: t('schoolFeedback.feedbacks.index.columns.questions'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, t('schoolFeedback.feedbacks.index.questionsCount', { count: row.original.questions?.length ?? 0 })),
  },
  {
    id: 'actions',
    header: t('schoolFeedback.common.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canFill.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('schoolFeedback.feedbacks.fill.index.fill'),
        onClick: () => router.push({ name: 'school.feedbacks.fill.form', params: { id: row.original.id } }),
      }, () => h(PenLine, { class: 'w-4 h-4 text-teal-600' })),
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolFeedback.feedbacks.fill.index.title')"
      :subtitle="t('schoolFeedback.feedbacks.fill.index.subtitle')"
      :icon="PenLine"
    />

    <BaseTable
      :columns="columns"
      :data="rows"
      :is-loading="isLoading"
    />
  </div>
</template>
