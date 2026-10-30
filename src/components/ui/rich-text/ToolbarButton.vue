<script setup lang="ts">
import { Button } from '@/components/ui/button';
import ToolbarTip from './ToolbarTip.vue';

defineProps<{
  label: string;
  shortcut?: string;
  active?: boolean;
  disabled?: boolean;
}>();

defineEmits<{
  (e: 'click', event: MouseEvent): void;
}>();
</script>

<template>
  <ToolbarTip :label="label" :shortcut="shortcut">
    <Button
      type="button"
      size="icon"
      variant="ghost"
      class="shrink-0"
      :class="active ? 'bg-teal-100 text-teal-800 hover:bg-teal-100' : 'text-slate-700'"
      :aria-label="label"
      :aria-pressed="active"
      :disabled="disabled"
      @click="$emit('click', $event)"
    >
      <slot />
    </Button>
  </ToolbarTip>
</template>
