<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Activity } from '@lucide/vue';
import BaseChart from '@/components/ui/chart/BaseChart.vue';
import { barOption, CHART_COLORS } from '@/lib/chart';
import { trendDayLabel } from '@/lib/domain/dashboard';
import type { AttendanceTrendDay } from '@/types/Dashboard/Overview/common';
import DashboardCardHeader from './DashboardCardHeader.vue';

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
  return barOption({
    categories: days.map((day) => trendDayLabel(day.day, t, te)),
    legend: false,
    solidGrid: true,
    stacked: true,
    barMaxWidth: 40,
    series: [
      { name: t('dashboard.present'), data: days.map((day) => day.present), color: CHART_COLORS.teal },
      { name: t('dashboard.late'), data: days.map((day) => day.late), color: CHART_COLORS.amber },
      { name: t('dashboard.absent'), data: days.map((day) => day.absent), color: CHART_COLORS.red },
    ],
  });
});
</script>

<template>
  <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
    <DashboardCardHeader :icon="Activity" :title="title" :subtitle="t('dashboard.trendSubtitle')">
      <ul class="flex flex-wrap items-center gap-4">
        <li v-for="item in legendItems" :key="item.label" class="flex items-center gap-1.5 text-xs font-medium text-slate-600 md:text-sm">
          <span :class="['size-2.5 rounded-sm', item.dot]" />
          {{ item.label }}
        </li>
      </ul>
    </DashboardCardHeader>
    <div class="mt-5 h-60 w-full">
      <BaseChart :option="option" :empty="isEmpty" :empty-text="t('dashboard.trendEmpty')" />
    </div>
  </div>
</template>
