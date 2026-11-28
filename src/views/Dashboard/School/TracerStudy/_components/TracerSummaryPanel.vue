<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Users } from '@lucide/vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import ProgressBar from '@/components/shared/ProgressBar.vue';
import type { TracerStudySummary, TracerStudySummaryCounts } from '@/types/School/TracerStudy/tracerStudy';

const { t } = useI18n();

const props = defineProps<{
  summary?: TracerStudySummary;
  isLoading?: boolean;
}>();

interface SummaryRow {
  key: keyof TracerStudySummaryCounts;
  label: string;
  variant: BadgeVariants['variant'];
}

const statusRows = computed<SummaryRow[]>(() => [
  { key: 'employed', label: t('schoolPeople.tracerStudy.careerStatus.Employed'), variant: 'success' },
  { key: 'higher_education', label: t('schoolPeople.tracerStudy.careerStatus.HigherEducation'), variant: 'teal' },
  { key: 'entrepreneur', label: t('schoolPeople.tracerStudy.careerStatus.Entrepreneur'), variant: 'navy' },
  { key: 'other', label: t('schoolPeople.tracerStudy.careerStatus.Other'), variant: 'outline' },
]);

const highlightRows = computed<SummaryRow[]>(() => [
  { key: 'bmw_total', label: t('schoolPeople.tracerStudy.summary.bmw'), variant: 'success' },
  { key: 'major_aligned', label: t('schoolPeople.tracerStudy.summary.majorAligned'), variant: 'tealOutline' },
  { key: 'multi_condition', label: t('schoolPeople.tracerStudy.summary.multiCondition'), variant: 'teal' },
]);

const waitingLabel = computed(() => {
  const months = props.summary?.average_waiting_period_months;
  return months === null || months === undefined ? '-' : t('schoolPeople.tracerStudy.months', { count: months });
});

const formatPercent = (value: number | undefined) => `${value ?? 0}%`;
</script>

<template>
  <div v-if="isLoading && !summary" class="bg-white rounded-md border border-slate-200 p-6 text-sm text-slate-500">
    {{ t('schoolPeople.tracerStudy.summary.loading') }}
  </div>

  <div v-else-if="summary" class="space-y-6">
    <div class="bg-white rounded-md border border-slate-200 p-6 space-y-4">
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-navy-internity">{{ t('schoolPeople.tracerStudy.summary.title') }}</h3>
          <p class="text-xs text-slate-500">{{ t('schoolPeople.tracerStudy.summary.subtitle') }}</p>
        </div>
        <Badge variant="teal" class="gap-1.5 px-3 py-1 text-sm">
          <Users class="w-4 h-4" />
          {{ t('schoolPeople.tracerStudy.summary.respondents', { count: summary.total_respondents }) }}
        </Badge>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          v-for="row in highlightRows"
          :key="row.key"
          class="rounded-md border border-slate-200 p-4 flex items-center justify-between gap-4"
        >
          <span class="text-sm text-slate-700">{{ row.label }}</span>
          <div class="flex items-center gap-2">
            <span class="text-lg font-bold text-navy-internity">{{ summary.counts[row.key] }}</span>
            <Badge :variant="row.variant">{{ formatPercent(summary.percentages[row.key]) }}</Badge>
          </div>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-md border border-slate-200 p-6 space-y-4">
      <div>
        <h3 class="text-base font-bold text-navy-internity">{{ t('schoolPeople.tracerStudy.summary.distribution') }}</h3>
        <p class="text-xs text-slate-500">{{ t('schoolPeople.tracerStudy.summary.distributionNote') }}</p>
      </div>
      <div v-for="row in statusRows" :key="row.key" class="space-y-1">
        <div class="flex items-center justify-between gap-4 text-sm">
          <Badge :variant="row.variant">{{ row.label }}</Badge>
          <span class="text-slate-700">
            {{ t('schoolPeople.tracerStudy.summary.alumniCount', { count: summary.counts[row.key], percent: formatPercent(summary.percentages[row.key]) }) }}
          </span>
        </div>
        <ProgressBar :value="summary.percentages[row.key] ?? 0" />
      </div>
    </div>

    <div class="bg-white rounded-md border border-slate-200 p-6 flex items-center justify-between gap-4">
      <span class="text-sm text-slate-700">{{ t('schoolPeople.tracerStudy.summary.averageWaiting') }}</span>
      <Badge variant="outline">{{ waitingLabel }}</Badge>
    </div>
  </div>

  <div v-else class="bg-white rounded-md border border-slate-200 p-6 text-sm text-slate-500">
    {{ t('schoolPeople.tracerStudy.summary.unavailable') }}
  </div>
</template>
