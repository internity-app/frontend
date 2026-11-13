<script setup lang="ts">
import { computed } from 'vue';
import type { Component } from 'vue';
import { CircleAlert, CircleCheck, Info, Lightbulb, TriangleAlert } from '@lucide/vue';

type InfoNoteVariant = 'info' | 'tip' | 'warning' | 'danger' | 'success';

const props = withDefaults(defineProps<{
  variant?: InfoNoteVariant;
  /** Kalimat pembuka yang dicetak tebal; isi catatan diletakkan di slot. */
  title?: string;
  icon?: Component;
}>(), {
  variant: 'info',
});

const STYLES: Record<InfoNoteVariant, { box: string; badge: string; icon: Component }> = {
  info: { box: 'border-sky-200 bg-sky-50 text-sky-900', badge: 'bg-sky-100 text-sky-600', icon: Info },
  tip: { box: 'border-teal-internity/30 bg-teal-internity/10 text-navy-internity', badge: 'bg-teal-internity/15 text-teal-dark-internity', icon: Lightbulb },
  warning: { box: 'border-amber-200 bg-amber-50 text-amber-900', badge: 'bg-amber-100 text-amber-600', icon: TriangleAlert },
  danger: { box: 'border-red-200 bg-red-50 text-red-900', badge: 'bg-red-100 text-red-600', icon: CircleAlert },
  success: { box: 'border-green-200 bg-green-50 text-green-900', badge: 'bg-green-100 text-green-600', icon: CircleCheck },
};

const style = computed(() => STYLES[props.variant]);
</script>

<template>
  <div role="note" :class="['flex items-start gap-3 rounded-xl border p-3 text-xs leading-relaxed md:text-sm', style.box]">
    <span :class="['flex size-7 shrink-0 items-center justify-center rounded-lg', style.badge]">
      <component :is="icon ?? style.icon" class="size-4" />
    </span>
    <div class="min-w-0 flex-1 space-y-0.5 self-center">
      <p v-if="title" class="font-semibold">{{ title }}</p>
      <div class="opacity-90">
        <slot />
      </div>
    </div>
  </div>
</template>
