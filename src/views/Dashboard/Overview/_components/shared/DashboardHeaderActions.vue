<script setup lang="ts">
import { computed, type Component } from 'vue';
import { Button } from '@/components/ui/button';

export interface DashboardAction {
  label: string;
  icon: Component;
  to: string;
  visible: boolean;
}

const props = defineProps<{
  actions: DashboardAction[];
}>();

/** Hanya tombol pertama yang lolos izin menjadi tombol utama, sisanya pendamping. */
const shown = computed(() => props.actions.filter((action) => action.visible));
</script>

<template>
  <Button
    v-for="(action, index) in shown"
    :key="action.to"
    as-child
    :variant="index === 0 ? 'navy' : 'outline'"
  >
    <RouterLink :to="action.to">
      <component :is="action.icon" />
      {{ action.label }}
    </RouterLink>
  </Button>
</template>
