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

const variantStyles = {
  "teal-internity": {
    iconBg: "bg-teal-internity/10 text-teal-internity",
    hover: "hover:shadow-md",
  },
  "navy-internity": {
    iconBg: "bg-navy-internity/10 text-navy-internity",
    hover: "hover:shadow-md",
  },
  blue: {
    iconBg: "bg-blue-700/10 text-blue-700",
    hover: "hover:shadow-md",
  },
  amber: {
    iconBg: "bg-amber-500/10 text-amber-500",
    hover: "hover:shadow-md",
  },
  success: {
    iconBg: "bg-emerald-500/10 text-emerald-500",
    hover: "hover:shadow-md",
  },
  danger: {
    iconBg: "bg-red-500/10 text-red-500",
    hover: "hover:shadow-md",
  },
};

const v = computed(() => variantStyles[props.variant] || variantStyles["teal-internity"]);
</script>

<template>
  <div :class="cn('relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 h-24 md:h-28', v.hover, props.class)">
    <div class="relative z-10 flex h-full items-center gap-3 md:gap-4 px-4 md:px-5">
      <div v-if="icon" :class="['flex size-11 md:size-12 shrink-0 items-center justify-center rounded-full', v.iconBg]">
        <component :is="icon" class="size-5 md:size-6" :stroke-width="2.5" />
      </div>
      <div class="flex min-w-0 flex-col justify-center">
        <span class="truncate text-xs font-bold uppercase tracking-wider text-navy-internity/90">
          {{ title }}
        </span>
        <div class="text-2xl md:text-3xl font-extrabold tracking-tight text-navy-internity">
          {{ value }}
        </div>
        <p v-if="scopeNote" class="truncate text-xs font-medium text-slate-400">
          {{ scopeNote }}
        </p>
      </div>
    </div>
    
    <!-- Background SVG wave -->
    <img
      src="/bg-stat-card.svg"
      alt=""
      width="200"
      height="100"
      class="absolute bottom-0 right-0 z-0 h-auto w-full opacity-90 pointer-events-none"
    />
  </div>
</template>
