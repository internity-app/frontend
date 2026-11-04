<script setup lang="ts">
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { BarChart, LineChart } from 'echarts/charts';
import { AriaComponent, GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import VChart from 'vue-echarts';
import { ChartLine } from 'lucide-vue-next';
import type { EChartsOption } from 'echarts';

use([CanvasRenderer, BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent, AriaComponent]);

defineProps<{
  option: EChartsOption;
  empty?: boolean;
  emptyText?: string;
}>();
</script>

<template>
  <div v-if="empty" class="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 text-center">
    <ChartLine class="size-8 text-slate-300" />
    <p class="text-sm text-slate-500">{{ emptyText }}</p>
  </div>
  <VChart v-else class="h-full w-full" :option="option" autoresize />
</template>
