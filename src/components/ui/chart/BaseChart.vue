<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { useResizeObserver } from '@vueuse/core';
import { init, use, type EChartsType } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { BarChart, LineChart } from 'echarts/charts';
import { AriaComponent, GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { ChartLine } from '@lucide/vue';
import type { EChartsOption } from 'echarts';

use([CanvasRenderer, BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent, AriaComponent]);

const props = defineProps<{
  option: EChartsOption;
  empty?: boolean;
  emptyText?: string;
}>();

const containerRef = ref<HTMLElement | null>(null);
const chartInstance = shallowRef<EChartsType | null>(null);

const renderChart = () => {
  if (!containerRef.value) return;
  if (!chartInstance.value) {
    chartInstance.value = init(containerRef.value);
  }
  chartInstance.value.setOption(props.option, true);
};

watch(
  [containerRef, () => props.option],
  ([el]) => {
    if (!el) {
      chartInstance.value?.dispose();
      chartInstance.value = null;
      return;
    }
    renderChart();
  },
  { deep: true },
);

useResizeObserver(containerRef, () => {
  chartInstance.value?.resize();
});

onBeforeUnmount(() => {
  chartInstance.value?.dispose();
  chartInstance.value = null;
});
</script>

<template>
  <div v-if="empty" class="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 text-center">
    <ChartLine class="size-8 text-slate-300" />
    <p class="text-sm text-slate-500">{{ emptyText }}</p>
  </div>
  <div v-else ref="containerRef" class="h-full w-full"></div>
</template>
