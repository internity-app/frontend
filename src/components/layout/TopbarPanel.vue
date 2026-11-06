<script setup lang="ts">
import type { Component } from 'vue'

/** Panel dropdown bersama untuk obrolan, pengumuman, dan notifikasi: kepala, isi yang menggulir, lalu kaki. */
defineProps<{
  open: boolean;
  title: string;
  subtitle?: string;
  icon: Component;
  tone?: 'teal' | 'amber';
}>();
</script>

<template>
  <transition
    enter-active-class="transition ease-out duration-200"
    enter-from-class="transform opacity-0 scale-95 -translate-y-2"
    enter-to-class="transform opacity-100 scale-100 translate-y-0"
    leave-active-class="transition ease-in duration-150"
    leave-from-class="transform opacity-100 scale-100 translate-y-0"
    leave-to-class="transform opacity-0 scale-95 -translate-y-2"
  >
    <div
      v-if="open"
      class="fixed inset-x-4 top-18 z-50 mt-2 origin-top-right overflow-hidden rounded-2xl bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:w-80 md:w-96"
    >
      <div class="flex items-center gap-3 px-4 py-3">
        <span
          :class="[
            'flex size-9 shrink-0 items-center justify-center rounded-xl',
            tone === 'amber' ? 'bg-amber-100 text-amber-700' : 'bg-teal-soft-internity text-teal-dark-hover-internity',
          ]"
        >
          <component :is="icon" class="size-4.5" />
        </span>
        <div class="min-w-0 flex-1">
          <h4 class="truncate text-sm font-bold text-navy-internity">{{ title }}</h4>
          <p v-if="subtitle" class="truncate text-xs text-slate-500">{{ subtitle }}</p>
        </div>
        <slot name="action" />
      </div>

      <div class="max-h-80 overflow-y-auto border-y border-slate-100">
        <slot />
      </div>

      <div class="p-2">
        <slot name="footer" />
      </div>
    </div>
  </transition>
</template>
