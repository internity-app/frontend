<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  Chart as ChartJS, Tooltip, BarElement, CategoryScale, LinearScale, PointElement, LineElement,
  type ChartData, type ChartOptions, type Plugin,
} from 'chart.js';
import { Bar, Line } from 'vue-chartjs';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartColumn, Table2 } from 'lucide-vue-next';
import { intlLocale } from '@/lib/locale';

ChartJS.register(Tooltip, BarElement, CategoryScale, LinearScale, PointElement, LineElement);

const props = defineProps<{
  type: 'Scale' | 'Options';
  distribution?: Record<string, number>;
  total: number;
  /** Daftar opsi pertanyaan sesuai urutan di survei; dipakai untuk huruf A, B, C dan opsi yang belum dipilih siapa pun. */
  options?: string[] | null;
}>();

const { t, te } = useI18n();

const TEAL = '#0F8389';
const INK = '#334155';
const TICK = '#64748B';
const GRID = '#E2E8F0';
const SCALE_VALUES = ['1', '2', '3', '4', '5'];

const showTable = ref(false);

const optionLetter = (index: number) => String.fromCharCode(65 + (index % 26));
const scaleText = (value: string) => (te(`ui.question.scale.${value}`) ? t(`ui.question.scale.${value}`) : null);

interface ChartRow {
  /** Teks di sumbu X. */
  tick: string | string[];
  /** Judul di tooltip dan tabel. */
  title: string;
  /** Huruf opsi untuk daftar keterangan di bawah grafik. */
  letter: string | null;
  text: string;
  count: number;
  percent: number;
}

const toRow = (key: string, count: number, tick: string | string[], title: string, letter: string | null): ChartRow => ({
  tick,
  title,
  letter,
  text: key,
  count,
  percent: props.total > 0 ? Math.round((count / props.total) * 100) : 0,
});

const rows = computed<ChartRow[]>(() => {
  const distribution = props.distribution ?? {};

  if (props.type === 'Scale') {
    const keys = [...new Set([...SCALE_VALUES, ...Object.keys(distribution)])]
      .sort((a, b) => a.localeCompare(b, intlLocale(), { numeric: true }));
    return keys.map((key) => {
      const text = scaleText(key);
      return toRow(key, distribution[key] ?? 0, text ? [key, text] : key, text ? `${key} - ${text}` : key, null);
    });
  }

  const defined = props.options ?? [];
  const lettered = defined.map((option, index) =>
    toRow(option, distribution[option] ?? 0, optionLetter(index), `${optionLetter(index)}. ${option}`, optionLetter(index)),
  );
  const extras = Object.keys(distribution)
    .filter((key) => !defined.includes(key))
    .sort((a, b) => a.localeCompare(b, intlLocale(), { numeric: true }))
    .map((key) => toRow(key, distribution[key], key, key, null));
  return [...lettered, ...extras];
});

const counts = computed(() => rows.value.map((row) => row.count));
const labels = computed(() => rows.value.map((row) => row.tick));
const legendRows = computed(() => rows.value.filter((row) => row.letter !== null));

const barData = computed<ChartData<'bar'>>(() => ({
  labels: labels.value,
  datasets: [{
    label: t('ui.question.chart.count'),
    data: counts.value,
    backgroundColor: TEAL,
    borderRadius: { topLeft: 4, topRight: 4 },
    borderSkipped: 'bottom',
    maxBarThickness: 32,
  }],
}));

const lineData = computed<ChartData<'line'>>(() => ({
  labels: labels.value,
  datasets: [{
    label: t('ui.question.chart.count'),
    data: counts.value,
    borderColor: TEAL,
    backgroundColor: TEAL,
    borderWidth: 2,
    tension: 0,
    pointRadius: 5,
    pointHoverRadius: 7,
    pointBackgroundColor: TEAL,
    pointBorderColor: '#FFFFFF',
    pointBorderWidth: 2,
  }],
}));

const tooltipTitle = (items: Array<{ dataIndex: number }>) => {
  const row = rows.value[items[0].dataIndex];
  return row.letter ? t('ui.question.chart.optionTitle', { letter: row.letter, text: row.text }) : row.title;
};
const tooltipLabel = (item: { dataIndex: number }) => {
  const row = rows.value[item.dataIndex];
  return t('ui.question.chart.tooltip', { count: row.count, percent: row.percent });
};

const commonScales = {
  x: { grid: { display: false }, ticks: { color: TICK } },
  y: {
    beginAtZero: true,
    grace: '15%',
    border: { display: false },
    grid: { color: GRID },
    ticks: { color: TICK, precision: 0 },
  },
};

const barOptions = computed<ChartOptions<'bar'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: { callbacks: { title: tooltipTitle, label: tooltipLabel } } },
  scales: commonScales,
}));

const lineOptions = computed<ChartOptions<'line'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: { callbacks: { title: tooltipTitle, label: tooltipLabel } } },
  scales: commonScales,
}));

/**
 * Jumlah orang ditulis di atas tiap batang atau titik, karena jawabannya hanya beberapa.
 */
interface LabelledChart {
  ctx: CanvasRenderingContext2D;
  getDatasetMeta: (index: number) => { data: Array<{ x: number; y: number }> };
}

const drawValueLabels = (chart: LabelledChart) => {
  const { ctx } = chart;
  ctx.save();
  ctx.fillStyle = INK;
  ctx.font = '600 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  chart.getDatasetMeta(0).data.forEach((element, index) => {
    ctx.fillText(String(counts.value[index]), element.x, element.y - 10);
  });
  ctx.restore();
};

const barValueLabels: Plugin<'bar'> = { id: 'valueLabels', afterDatasetsDraw: drawValueLabels };
const lineValueLabels: Plugin<'line'> = { id: 'valueLabels', afterDatasetsDraw: drawValueLabels };
</script>

<template>
  <div v-if="rows.length === 0 || total === 0" class="rounded-md border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
    {{ t('ui.question.chart.empty') }}
  </div>

  <div v-else class="space-y-3">
    <div class="flex justify-end">
      <Button variant="outline" size="sm" @click="showTable = !showTable">
        <ChartColumn v-if="showTable" class="w-4 h-4" />
        <Table2 v-else class="w-4 h-4" />
        {{ showTable ? t('ui.question.chart.viewChart') : t('ui.question.chart.viewTable') }}
      </Button>
    </div>

    <template v-if="!showTable">
      <div class="h-64" role="img" :aria-label="t('ui.question.chart.ariaLabel')">
        <Bar v-if="type === 'Options'" :data="barData" :options="barOptions" :plugins="[barValueLabels]" />
        <Line v-else :data="lineData" :options="lineOptions" :plugins="[lineValueLabels]" />
      </div>

      <ul v-if="legendRows.length" class="grid grid-cols-1 gap-x-6 gap-y-1 text-sm text-slate-600 md:grid-cols-2">
        <li v-for="row in legendRows" :key="row.letter ?? row.text" class="flex gap-2">
          <span class="font-bold text-navy-internity">{{ row.letter }}</span>
          <span>{{ row.text }}</span>
        </li>
      </ul>
    </template>

    <Table v-else>
      <TableHeader>
        <TableRow>
          <TableHead>{{ t('ui.question.chart.answer') }}</TableHead>
          <TableHead class="text-right">{{ t('ui.question.chart.count') }}</TableHead>
          <TableHead class="text-right">{{ t('ui.question.chart.percent') }}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="row in rows" :key="row.title">
          <TableCell>{{ row.title }}</TableCell>
          <TableCell class="text-right">{{ row.count }}</TableCell>
          <TableCell class="text-right">{{ row.percent }}%</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
