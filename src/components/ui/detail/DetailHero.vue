<script setup lang="ts">
import type { Component } from 'vue';

defineProps<{
  title: string;
  subtitle?: string | null;
  eyebrow?: string | null;
  icon?: Component;
  initials?: string | null;
  imageUrl?: string | null;
}>();
</script>

<template>
  <section class="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
    <div class="flex flex-col gap-4 p-5 md:flex-row md:items-start md:justify-between">
      <div class="flex min-w-0 items-center gap-4">
        <img v-if="imageUrl" :src="imageUrl" :alt="title" class="size-14 shrink-0 rounded-full object-cover" />
        <span
          v-else-if="initials"
          class="flex size-14 shrink-0 items-center justify-center rounded-full bg-navy-internity text-base font-semibold text-white"
        >
          {{ initials }}
        </span>
        <span v-else-if="icon" class="flex size-14 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600">
          <component :is="icon" class="size-6" />
        </span>

        <div class="min-w-0 space-y-1">
          <p v-if="eyebrow" class="text-sm text-slate-500">{{ eyebrow }}</p>
          <h2 class="break-words text-lg font-bold leading-tight text-navy-internity md:text-xl">{{ title }}</h2>
          <p v-if="subtitle" class="break-words text-sm text-slate-500">{{ subtitle }}</p>
          <div v-if="$slots.badges" class="flex flex-wrap items-center gap-2 pt-1">
            <slot name="badges" />
          </div>
        </div>
      </div>

      <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </div>

    <dl v-if="$slots.meta" class="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-slate-200 px-5 py-4 md:grid-cols-4">
      <slot name="meta" />
    </dl>
  </section>
</template>
