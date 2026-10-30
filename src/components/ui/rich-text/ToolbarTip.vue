<script setup lang="ts">
import { computed } from 'vue';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatShortcut } from '@/lib/shortcut';

const props = defineProps<{
  label: string;
  shortcut?: string;
}>();

const shortcutLabel = computed(() => (props.shortcut ? formatShortcut(props.shortcut) : ''));
</script>

<template>
  <Tooltip>
    <TooltipTrigger as-child>
      <slot />
    </TooltipTrigger>
    <TooltipContent>
      {{ label }}
      <kbd v-if="shortcutLabel" class="rounded bg-slate-700 px-1 font-sans">{{ shortcutLabel }}</kbd>
    </TooltipContent>
  </Tooltip>
</template>
