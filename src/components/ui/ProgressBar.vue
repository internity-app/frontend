<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<{
  value?: number;
  tone?: 'teal' | 'danger';
  size?: 'sm' | 'md';
  pulse?: boolean;
  /** Proses belum punya persentase: bar penuh dan berkedip sebagai penanda menunggu. */
  indeterminate?: boolean;
}>(), {
  value: 0,
  tone: 'teal',
  size: 'md',
  pulse: false,
  indeterminate: false,
});

// Lebar bar bergantung pada nilai runtime, jadi satu-satunya tempat yang memakai :style ada di komponen ini.
const width = computed(() => (props.indeterminate ? '100%' : `${Math.min(100, Math.max(0, props.value))}%`));
</script>

<template>
  <div :class="['w-full overflow-hidden rounded-full bg-slate-100', size === 'sm' ? 'h-1.5 md:h-2' : 'h-2']">
    <div
      :class="[
        'h-full rounded-full transition-all duration-500',
        tone === 'danger' ? 'bg-destructive' : 'bg-teal-internity',
        pulse || indeterminate ? 'animate-pulse' : '',
      ]"
      :style="{ width }"
    ></div>
  </div>
</template>
