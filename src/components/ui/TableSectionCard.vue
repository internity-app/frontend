<script setup lang="ts">
defineProps<{
  title: string;
}>();
</script>

<template>
  <div class="flex flex-col gap-5 rounded-2xl bg-white p-5 shadow-card">
    <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <h3 class="text-lg font-bold uppercase text-navy-internity lg:py-2">{{ title }}</h3>
      <div v-if="$slots.controls" class="flex flex-col gap-2.5 md:flex-row md:items-start lg:justify-end">
        <slot name="controls" />
      </div>
    </div>
    <slot />
  </div>
</template>
