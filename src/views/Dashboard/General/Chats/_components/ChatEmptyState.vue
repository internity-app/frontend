<script setup lang="ts">
import type { Component } from 'vue';

defineProps<{
  icon: Component;
  title: string;
  description?: string;
}>();
</script>

<template>
  <div class="flex h-full flex-col items-center justify-center gap-4 px-6 py-10 text-center">
    <div class="flex size-16 items-center justify-center rounded-2xl bg-teal-internity/10 text-teal-internity">
      <component :is="icon" class="size-8" />
    </div>
    <div class="space-y-1">
      <h3 class="text-base font-bold text-navy-internity">{{ title }}</h3>
      <p v-if="description" class="max-w-xs text-sm text-slate-500">{{ description }}</p>
    </div>
    <slot />
  </div>
</template>
