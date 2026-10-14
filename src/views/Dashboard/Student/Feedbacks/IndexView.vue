<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStudentFeedbacksQuery } from '@/hooks/Student/Feedbacks/feedback.queries';
import { useOwnPlacementOptionsQuery } from '@/hooks/Dashboard/ownPlacement.queries';
import { ClipboardCheck, PenLine, Eye, TriangleAlert } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Feedback } from '@/types/Student/Feedbacks/feedback';

const { t } = useI18n();
const router = useRouter();

const { options: placementOptions, isLoading: isLoadingPlacements } = useOwnPlacementOptionsQuery();
const selectedPlacementId = ref<number | undefined>(undefined);
const placementId = computed(() => selectedPlacementId.value ?? placementOptions.value[0]?.placementId);

/**
 * Menunggu daftar penempatan dimuat: tanpa itu permintaan pertama menandai
 * status terkirim dari respons mana pun milik user.
 */
const { data, isLoading } = useStudentFeedbacksQuery(placementId, computed(() => !isLoadingPlacements.value));
const rows = computed(() => data.value?.data ?? []);

const hasActiveFilters = computed(() => selectedPlacementId.value !== undefined);

const openFill = (feedback: Feedback) => {
  router.push({
    name: 'student.feedbacks.fill',
    params: { id: feedback.id },
    query: placementId.value ? { placement: String(placementId.value) } : undefined,
  });
};

const columns = computed<ColumnDef<Feedback>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('studentServices.feedbacks.index.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'title',
    header: t('studentServices.feedbacks.index.columns.title'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.title),
  },
  {
    id: 'questions',
    header: t('studentServices.feedbacks.index.columns.questions'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, t('studentServices.feedbacks.index.questionsCount', { count: row.original.questions?.length ?? 0 })),
  },
  {
    id: 'status',
    header: t('studentServices.feedbacks.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_submitted ? 'success' : 'warning' },
      () => row.original.is_submitted ? t('studentServices.feedbacks.index.submitted') : t('studentServices.feedbacks.index.notSubmitted')),
  },
  {
    id: 'actions',
    header: t('studentServices.feedbacks.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, {
        variant: 'outline',
        size: 'icon',
        title: row.original.is_submitted ? t('studentServices.feedbacks.index.viewAnswers') : t('studentServices.feedbacks.index.fill'),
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
      :title="t('studentServices.feedbacks.index.title')"
      :subtitle="t('studentServices.feedbacks.index.subtitle')"
      :icon="ClipboardCheck"
    />

    <div
      v-if="!isLoadingPlacements && placementOptions.length === 0"
      class="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    >
      <TriangleAlert class="w-4 h-4 mt-0.5 shrink-0" />
      <p>{{ t('studentServices.feedbacks.index.noPlacement') }}</p>
    </div>

    <FilterContainer v-if="placementOptions.length > 1" :has-active-filters="hasActiveFilters" @reset="selectedPlacementId = undefined">
      <Select
        :model-value="placementId ? String(placementId) : undefined"
        @update:model-value="(v) => { selectedPlacementId = Number(v); }"
      >
        <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentServices.feedbacks.index.selectStudent')" /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="opt in placementOptions" :key="opt.placementId" :value="String(opt.placementId)">
            {{ opt.studentName }} - {{ opt.companyName }}
          </SelectItem>
        </SelectContent>
      </Select>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="rows"
      :is-loading="isLoading"
    />
  </div>
</template>
