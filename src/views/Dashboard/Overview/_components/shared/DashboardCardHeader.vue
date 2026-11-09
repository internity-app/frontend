<script setup lang="ts">
import type { Component } from 'vue';

defineProps<{
  icon: Component;
  title: string;
  subtitle?: string;
}>();
</script>

<template>
  <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
    <div class="flex min-w-0 items-center gap-3">
      <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-internity/10 text-teal-internity">
        <component :is="icon" class="size-4.5" />
      </span>
      <div class="min-w-0">
        <h3 class="truncate text-base font-bold text-navy-internity md:text-lg">{{ title }}</h3>
        <p v-if="subtitle" class="truncate text-xs text-slate-500 md:text-sm">{{ subtitle }}</p>
      </div>
    </div>
    <slot />
  </div>
</template>
