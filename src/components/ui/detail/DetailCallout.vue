<script setup lang="ts">
import { computed, type Component } from 'vue';
import { CircleAlert, CircleCheck, Info, StickyNote, TriangleAlert } from '@lucide/vue';
import type { DetailCalloutVariant } from '@/types/Common/detail';

const props = withDefaults(defineProps<{
  variant?: DetailCalloutVariant;
  title?: string;
  icon?: Component;
}>(), {
  variant: 'neutral',
});

const VARIANT_CLASSES: Record<DetailCalloutVariant, { box: string; icon: string }> = {
  neutral: { box: 'border-slate-200 bg-slate-50 text-slate-700', icon: 'text-slate-400' },
  info: { box: 'border-teal-200 bg-teal-50 text-teal-dark-internity', icon: 'text-teal-internity' },
  success: { box: 'border-green-200 bg-green-50 text-green-900', icon: 'text-green-600' },
  warning: { box: 'border-amber-200 bg-amber-50 text-amber-900', icon: 'text-amber-600' },
  danger: { box: 'border-red-200 bg-red-50 text-red-900', icon: 'text-red-600' },
};

const DEFAULT_ICONS: Record<DetailCalloutVariant, Component> = {
  neutral: StickyNote,
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
};

const classes = computed(() => VARIANT_CLASSES[props.variant]);
const resolvedIcon = computed(() => props.icon ?? DEFAULT_ICONS[props.variant]);
</script>

<template>
  <div :class="['flex items-start gap-3 rounded-md border p-4 text-sm', classes.box]">
    <component :is="resolvedIcon" :class="['mt-0.5 size-4.5 shrink-0', classes.icon]" />
    <div class="min-w-0 space-y-1">
      <p v-if="title" class="font-semibold">{{ title }}</p>
      <div class="whitespace-pre-line break-words leading-relaxed">
        <slot />
      </div>
    </div>
  </div>
</template>
