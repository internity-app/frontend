<script setup lang="ts">
import { computed } from 'vue';
import ProgressBar from '@/components/shared/ProgressBar.vue';
import { intlLocale } from '@/lib/locale';

const props = defineProps<{
  distribution?: Record<string, number>;
  total: number;
}>();

const entries = computed(() =>
  Object.entries(props.distribution ?? {})
    .sort(([a], [b]) => a.localeCompare(b, intlLocale(), { numeric: true }))
    .map(([label, count]) => ({ label, count, percent: props.total > 0 ? Math.round((count / props.total) * 100) : 0 }))
);
</script>

<template>
  <div class="space-y-2">
    <div v-for="entry in entries" :key="entry.label" class="space-y-1">
      <div class="flex justify-between text-xs text-slate-600">
        <span>{{ entry.label }}</span>
        <span>{{ entry.count }} ({{ entry.percent }}%)</span>
      </div>
      <ProgressBar :value="entry.percent" />
    </div>
  </div>
</template>
