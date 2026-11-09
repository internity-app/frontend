<script setup lang="ts">
import { computed } from 'vue';
import type { DetailColumns } from '@/types/Common/detail';

const props = withDefaults(defineProps<{
  columns?: DetailColumns;
}>(), {
  columns: 2,
});

const COLUMN_CLASSES: Record<DetailColumns, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
  4: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4',
};

const gridClass = computed(() => COLUMN_CLASSES[props.columns]);
</script>

<template>
  <dl :class="['grid gap-x-8 gap-y-5', gridClass]">
    <slot />
  </dl>
</template>
