<script setup lang="ts">
import { computed } from 'vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { CAREER_STATUS_LABELS } from '@/types/School/TracerStudy/tracerStudy';
import type { TracerStudySummary, TracerStudySummaryCounts } from '@/types/School/TracerStudy/tracerStudy';

const props = defineProps<{
  summary?: TracerStudySummary;
  isLoading?: boolean;
}>();

interface SummaryRow {
  key: keyof TracerStudySummaryCounts;
  label: string;
  variant: BadgeVariants['variant'];
}

const statusRows: SummaryRow[] = [
  { key: 'employed', label: CAREER_STATUS_LABELS.Employed, variant: 'success' },
  { key: 'higher_education', label: CAREER_STATUS_LABELS.HigherEducation, variant: 'teal' },
  { key: 'entrepreneur', label: CAREER_STATUS_LABELS.Entrepreneur, variant: 'navy' },
  { key: 'other', label: CAREER_STATUS_LABELS.Other, variant: 'secondary' },
];

const highlightRows: SummaryRow[] = [
  { key: 'bmw_total', label: 'Bekerja, Melanjutkan, atau Berwirausaha (BMW)', variant: 'success' },
  { key: 'major_aligned', label: 'Pekerjaan/Studi Sesuai Jurusan', variant: 'tealOutline' },
];

const waitingLabel = computed(() => {
  const months = props.summary?.average_waiting_period_months;
  return months === null || months === undefined ? '-' : `${months} bulan`;
});

const formatPercent = (value: number | undefined) => `${value ?? 0}%`;
</script>

<template>
  <div v-if="isLoading && !summary" class="bg-white rounded-md border border-slate-200 p-6 text-sm text-slate-500">
    Memuat ringkasan...
  </div>

  <div v-else-if="summary" class="space-y-6">
    <div class="bg-white rounded-md border border-slate-200 p-6 space-y-4">
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-navy-internity">Ringkasan Tracer Study</h3>
          <p class="text-xs text-slate-500">Rekap status karier alumni berdasarkan tahun ajaran terpilih.</p>
        </div>
        <Badge variant="navyOutline">{{ summary.total_respondents }} responden</Badge>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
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
      <h3 class="text-base font-bold text-navy-internity">Distribusi Status Karier</h3>
      <div v-for="row in statusRows" :key="row.key" class="space-y-1">
        <div class="flex items-center justify-between gap-4 text-sm">
          <Badge :variant="row.variant">{{ row.label }}</Badge>
          <span class="text-slate-700">
            {{ summary.counts[row.key] }} alumni ({{ formatPercent(summary.percentages[row.key]) }})
          </span>
        </div>
        <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
          <div class="h-2 rounded-full bg-teal-internity" :style="{ width: formatPercent(summary.percentages[row.key]) }" />
        </div>
      </div>
    </div>

    <div class="bg-white rounded-md border border-slate-200 p-6 flex items-center justify-between gap-4">
      <span class="text-sm text-slate-700">Rata-rata masa tunggu mendapat pekerjaan/studi</span>
      <Badge variant="outline">{{ waitingLabel }}</Badge>
    </div>
  </div>
</template>
