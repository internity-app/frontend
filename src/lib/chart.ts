import type { BarSeriesOption, EChartsOption, LineSeriesOption } from 'echarts';

/** Warna status dipertahankan agar sama dengan kartu statistik; teal adalah warna utama merek. */
export const CHART_COLORS = {
  teal: '#0F8389',
  amber: '#F59E0B',
  red: '#EF4444',
  blue: '#3B82F6',
  indigo: '#6366F1',
  green: '#10B981',
} as const;

const INK = '#334155';
const TICK = '#64748B';
const GRID = '#E2E8F0';

export interface ChartSeries {
  name: string;
  data: number[];
  color: string;
}

interface AxisTooltipParams {
  dataIndex: number;
  value: unknown;
}

interface ChartInput {
  /** Teks sumbu X; larik berarti beberapa baris. */
  categories: Array<string | string[]>;
  series: ChartSeries[];
  /** Warna per batang untuk grafik dengan satu seri. */
  colors?: string[];
  /** Tulis angka di atas batang atau titik. */
  valueLabels?: boolean;
  /** Garis melengkung secara bawaan; matikan untuk data berurutan seperti skala 1 sampai 5. */
  smooth?: boolean;
  /** Isi tooltip sendiri; bila kosong memakai tooltip bawaan. */
  tooltip?: (index: number, value: number) => string;
}

const withAlpha = (hex: string, alpha: number) => `${hex}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`;

const fade = (color: string, top: number, bottom: number) => ({
  type: 'linear' as const,
  x: 0,
  y: 0,
  x2: 0,
  y2: 1,
  colorStops: [
    { offset: 0, color: withAlpha(color, top) },
    { offset: 1, color: withAlpha(color, bottom) },
  ],
});

const frame = (input: ChartInput, axisPointer: 'line' | 'shadow'): EChartsOption => {
  const legend = input.series.length > 1;
  const tooltip = input.tooltip;

  return {
    aria: { enabled: true },
    animationDuration: 700,
    animationEasing: 'cubicOut',
    color: input.series.map((item) => item.color),
    grid: { left: 8, right: 16, top: legend ? 44 : 20, bottom: 8, containLabel: true },
    legend: {
      show: legend,
      top: 0,
      left: 0,
      icon: 'roundRect',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 18,
      textStyle: { color: INK },
    },
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: '#FFFFFF',
      borderColor: GRID,
      textStyle: { color: INK },
      extraCssText: 'border-radius: 10px; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);',
      axisPointer: axisPointer === 'line'
        ? { type: 'line', lineStyle: { color: GRID, width: 1 } }
        : { type: 'shadow', shadowStyle: { color: 'rgba(15, 131, 137, 0.06)' } },
      ...(tooltip
        ? {
          formatter: (params: AxisTooltipParams | AxisTooltipParams[]) => {
            const first = Array.isArray(params) ? params[0] : params;
            return tooltip(first.dataIndex, Number(first.value));
          },
        }
        : {}),
    },
    xAxis: {
      type: 'category',
      data: input.categories.map((category) => (Array.isArray(category) ? category.join('\n') : category)),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: GRID } },
      axisLabel: { color: TICK, interval: 0 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitLine: { lineStyle: { color: GRID, type: 'dashed' } },
      axisLabel: { color: TICK },
    },
  };
};

const valueLabel = (show: boolean | undefined) => (show
  ? { show: true, position: 'top' as const, color: INK, fontWeight: 600, distance: 8 }
  : undefined);

export const barOption = (input: ChartInput): EChartsOption => ({
  ...frame(input, 'shadow'),
  series: input.series.map<BarSeriesOption>((item) => ({
    type: 'bar',
    name: item.name,
    barMaxWidth: 36,
    barGap: '20%',
    label: valueLabel(input.valueLabels),
    emphasis: { focus: 'series' },
    data: item.data.map((value, index) => ({
      value,
      itemStyle: {
        color: fade(input.colors?.[index] ?? item.color, 1, 0.72),
        borderRadius: [6, 6, 0, 0],
      },
    })),
  })),
});

export const lineOption = (input: ChartInput): EChartsOption => ({
  ...frame(input, 'line'),
  series: input.series.map<LineSeriesOption>((item) => ({
    type: 'line',
    name: item.name,
    smooth: input.smooth === false ? false : 0.35,
    symbol: 'circle',
    symbolSize: 8,
    label: valueLabel(input.valueLabels),
    lineStyle: { width: 2.5, color: item.color },
    itemStyle: { color: item.color, borderColor: '#FFFFFF', borderWidth: 2 },
    areaStyle: { color: fade(item.color, 0.22, 0.02) },
    emphasis: { focus: 'series' },
    data: item.data,
  })),
});
