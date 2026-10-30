<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CheckCircle2 } from 'lucide-vue-next';
import { isTotalHundred } from '@/lib/assessment';

const props = defineProps<{
  total: number;
  label: string;
  /** Bilah lebih tipis untuk kelompok sub-komponen. */
  compact?: boolean;
}>();

const { t } = useI18n();

const complete = computed(() => isTotalHundred(props.total));
const percent = computed(() => Math.min(Math.max(props.total, 0), 100));
const gap = computed(() => Math.round(Math.abs(100 - props.total) * 100) / 100);

const barClass = computed(() => {
  if (complete.value) return 'bg-teal-internity';
  return props.total > 100 ? 'bg-destructive' : 'bg-amber-500';
});
const textClass = computed(() => {
  if (complete.value) return 'text-teal-internity';
  return props.total > 100 ? 'text-destructive' : 'text-amber-600';
});
const hint = computed(() => {
  if (complete.value) return t('assessment.templates.form.weightComplete');
  return t(props.total > 100 ? 'assessment.templates.form.weightExceeded' : 'assessment.templates.form.weightRemaining', { value: gap.value });
});
</script>

<template>
  <div class="space-y-1.5">
    <div class="flex items-center justify-between gap-3 text-xs">
      <span class="font-medium text-slate-600">{{ label }}</span>
      <span class="flex items-center gap-1 font-bold" :class="textClass">
        <CheckCircle2 v-if="complete" class="w-3.5 h-3.5 animate-in zoom-in duration-300" />
        {{ total }} / 100% · {{ hint }}
      </span>
    </div>
    <div
      class="w-full overflow-hidden rounded-full bg-slate-200"
      :class="compact ? 'h-1.5' : 'h-2.5'"
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="percent"
    >
      <div class="h-full rounded-full transition-all duration-700 ease-out motion-reduce:transition-none" :class="barClass" :style="{ width: `${percent}%` }" />
    </div>
  </div>
</template>
