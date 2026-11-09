<script setup lang="ts">
import type { Component } from 'vue';
import { SearchX } from '@lucide/vue';

withDefaults(defineProps<{
  title: string;
  description?: string | null;
  icon?: Component;
}>(), {
  icon: SearchX,
});
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <span class="flex size-14 items-center justify-center rounded-md bg-slate-100 text-slate-400">
      <component :is="icon" class="size-7" />
    </span>
    <div class="space-y-1">
      <p class="text-base font-semibold text-navy-internity">{{ title }}</p>
      <p v-if="description" class="mx-auto max-w-md text-sm text-slate-500">{{ description }}</p>
    </div>
    <div v-if="$slots.default" class="pt-1">
      <slot />
    </div>
  </div>
</template>
