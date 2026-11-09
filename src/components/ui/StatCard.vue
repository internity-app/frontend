<script setup lang="ts">
import { computed, type Component } from 'vue';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: Component;
  scopeNote?: string;
  class?: string;
  variant?: "teal-internity" | "navy-internity" | "blue" | "amber" | "success" | "danger";
}

const props = withDefaults(defineProps<StatCardProps>(), {
  class: '',
  variant: 'teal-internity',
});

const ICON_STYLES = {
  "teal-internity": "bg-teal-internity/10 text-teal-internity",
  "navy-internity": "bg-navy-internity/10 text-navy-internity",
  blue: "bg-blue-100 text-blue-700",
  amber: "bg-amber-100 text-amber-700",
  success: "bg-green-100 text-green-700",
  danger: "bg-red-100 text-red-700",
};

const iconClass = computed(() => ICON_STYLES[props.variant] || ICON_STYLES["teal-internity"]);
</script>

<template>
  <div :class="cn('flex items-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm transition-shadow duration-300 hover:shadow-md', props.class)">
    <div v-if="icon" :class="['flex size-12 shrink-0 items-center justify-center rounded-full', iconClass]">
      <component :is="icon" class="size-5" />
    </div>
    <div class="flex min-w-0 flex-col">
      <span class="truncate text-xs font-medium text-slate-500 md:text-sm">{{ title }}</span>
      <span class="text-2xl font-bold tracking-tight text-navy-internity md:text-3xl">{{ value }}</span>
      <span v-if="scopeNote" class="truncate text-xs text-slate-400">{{ scopeNote }}</span>
    </div>
  </div>
</template>
