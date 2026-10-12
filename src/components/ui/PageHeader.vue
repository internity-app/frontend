<script setup lang="ts">
import { computed, type Component } from 'vue';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: Component;
  badge?: string;
}

const props = defineProps<PageHeaderProps>();

const badgeText = computed(() => props.badge || props.title);
</script>

<template>
  <div 
    class="relative overflow-hidden rounded-3xl w-full flex items-center shadow-sm min-h-40 md:min-h-50 lg:min-h-55 h-auto border border-slate-200"
    style="background: linear-gradient(to right, #F0F8FA, #DEEFF4);"
  >
    <!-- Background SVG -->
    <img 
      src="/pageHeader.svg" 
      alt="" 
      class="absolute inset-0 w-full h-full object-cover object-right pointer-events-none z-0" 
    />

    <!-- Content -->
    <div class="relative z-10 flex w-full flex-col justify-center p-6 md:p-8">
      <div class="flex-1 w-full sm:w-1/2 flex flex-col items-start justify-center gap-1 md:gap-2">
        <!-- Badge -->
        <span 
          class="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm"
          style="background-color: #CBE4F7; color: #138A95;"
        >
          {{ badgeText }}
        </span>
        
        <!-- Title -->
        <h1 
          class="text-2xl md:text-4xl font-extrabold tracking-tight flex items-center gap-2"
          style="color: #051322;"
        >
          <component v-if="icon" :is="icon" :size="32" class="shrink-0" style="color: #051322;" />
          {{ title }}
        </h1>
        
        <!-- Subtitle -->
        <p v-if="subtitle"
          class="text-sm md:text-base font-semibold leading-relaxed mt-1"
          style="color: rgba(5, 19, 34, 0.85);"
        >
          {{ subtitle }}
        </p>

        <!-- Action -->
        <div v-if="$slots.action" class="mt-4 flex flex-wrap items-center gap-3">
          <slot name="action"></slot>
        </div>
      </div>
    </div>
  </div>
</template>
