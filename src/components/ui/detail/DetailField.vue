<script setup lang="ts">
import type { Component } from 'vue';

defineProps<{
  label: string;
  value?: string | number | null;
  icon?: Component;
  full?: boolean;
}>();
</script>

<template>
  <div :class="['min-w-0', full ? 'col-span-full' : '']">
    <dt class="text-xs font-medium text-slate-500">{{ label }}</dt>
    <dd class="mt-1 break-words text-sm font-semibold text-slate-900">
      <slot>
        <span v-if="value === null || value === undefined || value === ''" class="font-normal text-slate-400">-</span>
        <template v-else>{{ value }}</template>
      </slot>
    </dd>
  </div>
</template>
