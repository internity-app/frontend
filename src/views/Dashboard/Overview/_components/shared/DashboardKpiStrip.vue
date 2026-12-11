<script setup lang="ts">
import type { Component } from 'vue';
import { RouterLink } from 'vue-router';

export interface KpiItem {
  title: string;
  value: string | number;
  note?: string;
  icon: Component;
  tone: 'teal' | 'navy' | 'success' | 'amber' | 'danger';
  progress?: number;
  to?: string;
}

defineProps<{
  items: KpiItem[];
}>();

const TONES = {
  teal: 'bg-teal-internity/10 text-teal-internity',
  navy: 'bg-navy-internity/10 text-navy-internity',
  success: 'bg-green-100 text-green-700',
  amber: 'bg-amber-100 text-amber-700',
  danger: 'bg-red-100 text-red-700',
};

const RADIUS = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
</script>

<template>
  <div class="grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:grid-cols-2 lg:grid-cols-4">
    <component
      :is="item.to ? RouterLink : 'div'"
      v-for="(item, index) in items"
      :key="item.title"
      v-bind="item.to ? { to: item.to } : {}"
      :class="[
        'flex items-center gap-4 border-slate-100 px-5 py-5',
        item.to ? 'outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-internity' : '',
        index > 0 ? 'border-t sm:border-t-0' : '',
        index % 2 === 1 ? 'sm:border-l' : '',
        index >= 2 ? 'sm:border-t lg:border-t-0' : '',
        index === 2 ? 'lg:border-l' : '',
      ]"
    >
      <span v-if="item.progress !== undefined" class="relative flex size-13 shrink-0 items-center justify-center text-teal-internity">
        <svg class="absolute inset-0 size-full -rotate-90" viewBox="0 0 52 52" aria-hidden="true">
          <circle cx="26" cy="26" :r="RADIUS" fill="none" stroke-width="5" class="stroke-teal-internity/15" />
          <circle
            cx="26"
            cy="26"
            :r="RADIUS"
            fill="none"
            stroke-width="5"
            stroke-linecap="round"
            class="stroke-teal-internity"
            :stroke-dasharray="CIRCUMFERENCE"
            :stroke-dashoffset="CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, item.progress)))"
          />
        </svg>
        <component :is="item.icon" class="size-5" />
      </span>
      <span v-else :class="['flex size-13 shrink-0 items-center justify-center rounded-full', TONES[item.tone]]">
        <component :is="item.icon" class="size-5" />
      </span>

      <div class="min-w-0">
        <p class="truncate text-xs font-medium text-slate-500 md:text-sm">{{ item.title }}</p>
        <p class="text-2xl font-bold tracking-tight text-navy-internity md:text-3xl">{{ item.value }}</p>
        <p v-if="item.note" class="truncate text-xs text-slate-400">{{ item.note }}</p>
      </div>
    </component>
  </div>
</template>
