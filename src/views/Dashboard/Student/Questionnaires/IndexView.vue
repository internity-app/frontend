<script setup lang="ts">
import { h, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStudentQuestionnairesQuery } from '@/hooks/Student/Questionnaires/questionnaire.queries';
import { useOwnPlacementOptionsQuery } from '@/hooks/Dashboard/ownPlacement.queries';
import { ClipboardList, PenLine, Eye, TriangleAlert } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Questionnaire } from '@/types/Student/Questionnaires/questionnaire';

const { t } = useI18n();
const router = useRouter();

const { options: placementOptions, isLoading: isLoadingPlacements } = useOwnPlacementOptionsQuery();
const placementId = computed(() => placementOptions.value[0]?.placementId);

const { data, isLoading } = useStudentQuestionnairesQuery();
const rows = computed(() => data.value?.data ?? []);

const openFill = (questionnaire: Questionnaire) => {
  router.push({ name: 'student.questionnaires.fill', params: { id: questionnaire.id } });
};

const columns = computed<ColumnDef<Questionnaire>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('studentServices.questionnaires.index.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'title',
    header: t('studentServices.questionnaires.index.columns.title'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.title),
      row.original.company ? h('span', { class: 'text-xs text-slate-500' }, row.original.company.name) : null,
    ]),
  },
  {
    id: 'questions',
    header: t('studentServices.questionnaires.index.columns.questions'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, t('studentServices.questionnaires.index.questionsCount', { count: row.original.questions?.length ?? 0 })),
  },
  {
    id: 'status',
    header: t('studentServices.questionnaires.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_submitted ? 'success' : 'warning' },
      () => row.original.is_submitted ? t('studentServices.questionnaires.index.submitted') : t('studentServices.questionnaires.index.notSubmitted')),
  },
  {
    id: 'actions',
    header: t('studentServices.questionnaires.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, {
        variant: 'outline',
        size: 'icon',
        title: row.original.is_submitted ? t('studentServices.questionnaires.index.viewAnswers') : t('studentServices.questionnaires.index.fill'),
        disabled: !placementId.value,
        onClick: () => openFill(row.original),
      }, () => row.original.is_submitted
        ? h(Eye, { class: 'w-4 h-4' })
        : h(PenLine, { class: 'w-4 h-4 text-teal-600' })),
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('studentServices.questionnaires.index.title')"
      :subtitle="t('studentServices.questionnaires.index.subtitle')"
      :icon="ClipboardList"
    />

    <div
      v-if="!isLoadingPlacements && placementOptions.length === 0"
      class="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    >
      <TriangleAlert class="w-4 h-4 mt-0.5 shrink-0" />
      <p>{{ t('studentServices.questionnaires.index.noPlacement') }}</p>
    </div>

    <BaseTable
      :columns="columns"
      :data="rows"
      :is-loading="isLoading"
    />
  </div>
</template>
