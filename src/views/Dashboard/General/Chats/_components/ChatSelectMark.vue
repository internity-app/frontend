<script setup lang="ts">
import { Check } from '@lucide/vue';

defineProps<{
  selected?: boolean;
}>();
</script>

<template>
  <span
    :class="[
      'flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
      selected ? 'border-teal-internity bg-teal-internity text-white' : 'border-slate-300 bg-white',
    ]"
    aria-hidden="true"
  >
    <Check v-if="selected" class="size-3" />
  </span>
</template>
