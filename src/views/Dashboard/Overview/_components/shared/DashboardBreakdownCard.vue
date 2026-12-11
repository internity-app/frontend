<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { FileText, UserCheck } from '@lucide/vue';
import type { AttendanceSummary, JournalSummary } from '@/types/Dashboard/Overview/student';
import DashboardCardHeader from './DashboardCardHeader.vue';

type Tone = 'good' | 'warning' | 'info' | 'danger' | 'neutral';

const props = defineProps<{
  kind: 'attendance' | 'journal';
  attendance?: AttendanceSummary | null;
  journal?: JournalSummary | null;
}>();

const { t } = useI18n();

/** Order is fixed so adjacent segments stay distinguishable under colour-vision deficiency. */
const TONES: Record<Tone, string> = {
  good: 'bg-teal-internity',
  warning: 'bg-amber-500',
  info: 'bg-sky-700',
  danger: 'bg-red-600',
  neutral: 'bg-slate-400',
};

const segments = computed<{ key: string; label: string; value: number; tone: Tone }[]>(() => {
  if (props.kind === 'attendance') {
    const s = props.attendance;
    return [
      { key: 'present', label: t('dashboard.breakdown.present'), value: s?.present ?? 0, tone: 'good' },
      { key: 'late', label: t('dashboard.breakdown.late'), value: s?.late ?? 0, tone: 'warning' },
      { key: 'leave', label: t('dashboard.breakdown.leaveSick'), value: (s?.permission ?? 0) + (s?.sick ?? 0), tone: 'info' },
      { key: 'alfa', label: t('dashboard.breakdown.alfa'), value: s?.alfa ?? 0, tone: 'danger' },
      { key: 'compensation', label: t('dashboard.breakdown.compensation'), value: s?.compensation ?? 0, tone: 'neutral' },
    ];
  }
  const s = props.journal;
  return [
    { key: 'approved', label: t('dashboard.breakdown.approved'), value: s?.approved ?? 0, tone: 'good' },
    { key: 'pending', label: t('dashboard.breakdown.pending'), value: s?.pending ?? 0, tone: 'warning' },
    { key: 'revision', label: t('dashboard.breakdown.revision'), value: s?.revision ?? 0, tone: 'info' },
    { key: 'rejected', label: t('dashboard.breakdown.rejected'), value: s?.rejected ?? 0, tone: 'danger' },
  ];
});

const total = computed(() => segments.value.reduce((sum, segment) => sum + segment.value, 0));
const subtitle = computed(() => (props.kind === 'journal'
  ? t('dashboard.breakdown.journalSubmitted', { count: props.journal?.total_submitted ?? 0 })
  : t('dashboard.breakdown.attendanceRecorded', { count: total.value })));
const ariaSummary = computed(() => segments.value.map((segment) => `${segment.label}: ${segment.value}`).join(', '));
</script>

<template>
  <div class="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
    <DashboardCardHeader
      :icon="kind === 'attendance' ? UserCheck : FileText"
      :title="kind === 'attendance' ? t('dashboard.breakdown.attendanceTitle') : t('dashboard.breakdown.journalTitle')"
      :subtitle="subtitle"
    />

    <div v-if="total > 0" class="mt-5 flex h-3 w-full gap-0.5" role="img" :aria-label="ariaSummary">
      <span
        v-for="segment in segments.filter((item) => item.value > 0)"
        :key="segment.key"
        :class="['h-full basis-0 first:rounded-l-full last:rounded-r-full', TONES[segment.tone]]"
        :style="{ flexGrow: segment.value }"
        :title="`${segment.label}: ${segment.value}`"
      />
    </div>
    <div v-else class="mt-5 h-3 w-full rounded-full bg-slate-100" />

    <ul class="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3">
      <li v-for="segment in segments" :key="segment.key" class="flex min-w-0 items-center gap-2 text-sm">
        <span :class="['size-2.5 shrink-0 rounded-full', TONES[segment.tone]]" aria-hidden="true" />
        <span class="min-w-0 flex-1 truncate text-slate-600">{{ segment.label }}</span>
        <span class="font-semibold tabular-nums text-navy-internity">{{ segment.value }}</span>
      </li>
    </ul>
  </div>
</template>
