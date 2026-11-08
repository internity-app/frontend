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

const legendItems = computed(() => [
  { label: t('dashboard.present'), dot: 'bg-teal-internity' },
  { label: t('dashboard.late'), dot: 'bg-amber-500' },
  { label: t('dashboard.absent'), dot: 'bg-red-500' },
]);

const option = computed(() => {
  const days = props.trend ?? [];
  return lineOption({
    categories: days.map((day) => trendDayLabel(day.day, t, te)),
    legend: false,
    solidGrid: true,
    series: [
      { name: t('dashboard.present'), data: days.map((day) => day.present), color: CHART_COLORS.teal, area: 0.1, symbol: 'emptyCircle', width: 3 },
      { name: t('dashboard.late'), data: days.map((day) => day.late), color: CHART_COLORS.amber, area: false, symbol: 'none' },
      { name: t('dashboard.absent'), data: days.map((day) => day.absent), color: CHART_COLORS.red, area: false, symbol: 'none' },
    ],
  });
});
</script>

<template>
  <div class="rounded-2xl border border-slate-200 bg-white p-6">
    <div class="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <h3 class="flex items-center gap-2 text-xl font-bold text-navy-internity">
        <Activity :size="20" class="text-teal-internity" />
        {{ title }}
      </h3>
      <ul class="flex flex-wrap items-center gap-4">
        <li v-for="item in legendItems" :key="item.label" class="flex items-center gap-1.5 text-sm font-medium text-slate-600">
          <span :class="['size-2.5 rounded-full', item.dot]" />
          {{ item.label }}
        </li>
      </ul>
    </div>
    <div class="h-60 w-full">
      <BaseChart :option="option" :empty="isEmpty" :empty-text="t('dashboard.trendEmpty')" />
    </div>
  </div>
</template>
