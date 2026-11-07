<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Activity } from '@lucide/vue';
import BaseChart from '@/components/ui/chart/BaseChart.vue';
import { lineOption, CHART_COLORS } from '@/lib/chart';
import { trendDayLabel } from '@/lib/dashboard';
import type { AttendanceTrendDay } from '@/types/Dashboard/Overview/common';

const props = defineProps<{
  title: string;
  trend?: AttendanceTrendDay[];
}>();

const { t, te } = useI18n();

const isEmpty = computed(() => (props.trend ?? []).every((day) => day.present + day.late + day.absent === 0));

const option = computed(() => {
  const days = props.trend ?? [];
  return lineOption({
    categories: days.map((day) => trendDayLabel(day.day, t, te)),
    series: [
      { name: t('dashboard.present'), data: days.map((day) => day.present), color: CHART_COLORS.teal },
      { name: t('dashboard.late'), data: days.map((day) => day.late), color: CHART_COLORS.amber },
      { name: t('dashboard.absent'), data: days.map((day) => day.absent), color: CHART_COLORS.red },
    ],
  });
});
</script>

<template>
  <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    <h3 class="mb-6 flex items-center gap-2 text-lg font-bold text-navy-internity">
      <Activity :size="20" class="text-teal-internity" />
      {{ title }}
    </h3>
    <div class="h-72 w-full">
      <BaseChart :option="option" :empty="isEmpty" :empty-text="t('dashboard.trendEmpty')" />
    </div>
  </div>
</template>
