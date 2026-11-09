<script setup lang="ts">
import type { Component } from 'vue';
import { CircleCheck, CircleX, Clock, Dot } from '@lucide/vue';
import type { DetailStep, DetailStepStatus } from '@/types/Common/detail';

defineProps<{
  items: DetailStep[];
}>();

const STEP_ICONS: Record<DetailStepStatus, Component> = {
  done: CircleCheck,
  rejected: CircleX,
  current: Clock,
  pending: Dot,
};

const STEP_CLASSES: Record<DetailStepStatus, string> = {
  done: 'bg-green-100 text-green-600',
  rejected: 'bg-red-100 text-red-600',
  current: 'bg-amber-100 text-amber-600',
  pending: 'bg-slate-100 text-slate-400',
};
</script>

<template>
  <ol class="space-y-0">
    <li v-for="(item, index) in items" :key="item.key" class="relative flex gap-3 pb-5 last:pb-0">
      <span
        v-if="index < items.length - 1"
        class="absolute left-4 top-9 -ml-px h-full w-0.5 bg-slate-100"
        aria-hidden="true"
      ></span>
      <span :class="['relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full', STEP_CLASSES[item.status]]">
        <component :is="STEP_ICONS[item.status]" class="size-4.5" />
      </span>
      <div class="min-w-0 pt-1">
        <p class="text-sm font-semibold text-navy-internity">{{ item.title }}</p>
        <p v-if="item.description" class="break-words text-sm text-slate-600">{{ item.description }}</p>
        <p v-if="item.meta" class="text-xs text-slate-400">{{ item.meta }}</p>
      </div>
    </li>
  </ol>
</template>
