<script setup lang="ts">
import { h, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCompanyFillableFeedbacksQuery } from '@/hooks/Company/FeedbackResponses/feedbackResponse.queries';
import { PenLine } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Feedback } from '@/types/School/Feedbacks/feedback';

const { t, te } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canFill = computed(() => authStore.hasPermission('feedbacks:read'));

const { data, isLoading } = useCompanyFillableFeedbacksQuery();
const rows = computed(() => data.value?.data ?? []);

const targetRoleLabel = (role: string) => {
  const key = `companyAssessment.feedbackResponses.targetRole.${role}`;
  return te(key) ? t(key) : role;
};

const columns = computed<ColumnDef<Feedback>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyAssessment.feedbackResponses.index.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    accessorKey: 'title',
    header: t('companyAssessment.feedbackResponses.index.columns.title'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.title),
  },
  {
    accessorKey: 'target_role',
    header: t('companyAssessment.feedbackResponses.index.columns.target'),
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => targetRoleLabel(row.original.target_role)),
  },
  {
    id: 'questions',
    header: t('companyAssessment.feedbackResponses.index.columns.questions'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, t('companyAssessment.feedbackResponses.index.questionsCount', { count: row.original.questions?.length ?? 0 })),
  },
  {
    id: 'actions',
    header: t('companyAssessment.feedbackResponses.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canFill.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyAssessment.feedbackResponses.index.fill'),
        onClick: () => router.push({ name: 'company.feedback-responses.fill', params: { id: row.original.id } }),
      }, () => h(PenLine, { class: 'w-4 h-4 text-teal-600' })),
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyAssessment.feedbackResponses.index.title')"
      :subtitle="t('companyAssessment.feedbackResponses.index.subtitle')"
      :icon="PenLine"
    />

    <BaseTable
      :columns="columns"
      :data="rows"
      :is-loading="isLoading"
    />
  </div>
</template>
