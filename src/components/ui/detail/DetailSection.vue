<script setup lang="ts">
import type { Component } from 'vue';

withDefaults(defineProps<{
  title?: string;
  description?: string | null;
  icon?: Component;
  padded?: boolean;
}>(), {
  padded: true,
});
</script>

<template>
  <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <header v-if="title" class="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-4">
      <div class="flex min-w-0 items-center gap-3">
        <span v-if="icon" class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-internity/10 text-teal-internity">
          <component :is="icon" class="size-4.5" />
        </span>
        <div class="min-w-0">
          <h3 class="text-base font-bold text-navy-internity">{{ title }}</h3>
          <p v-if="description" class="mt-0.5 text-xs text-slate-500">{{ description }}</p>
        </div>
      </div>
      <div v-if="$slots.action" class="flex flex-wrap items-center gap-2">
        <slot name="action" />
      </div>
    </header>

    <div :class="padded ? (title ? 'px-5 pb-5' : 'p-5') : ''">
      <slot />
    </div>

    <footer v-if="$slots.footer" class="border-t border-slate-200 bg-slate-50 px-5 py-3">
      <slot name="footer" />
    </footer>
  </section>
</template>
