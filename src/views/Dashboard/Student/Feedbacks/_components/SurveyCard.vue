<script setup lang="ts">
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, PenLine } from 'lucide-vue-next';

defineProps<{
  title: string;
  subtitle?: string | null;
  meta: string;
  submitted: boolean;
  statusLabel: string;
  actionLabel: string;
  disabled?: boolean;
}>();

defineEmits<{
  (e: 'open'): void;
}>();
</script>

<template>
  <div class="flex flex-col justify-between gap-4 rounded-md border border-slate-200 bg-white p-5 shadow-sm">
    <div class="space-y-2">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h3 class="font-bold text-navy-internity">{{ title }}</h3>
          <p v-if="subtitle" class="text-xs text-slate-500">{{ subtitle }}</p>
        </div>
        <Badge :variant="submitted ? 'success' : 'warning'" class="shrink-0">{{ statusLabel }}</Badge>
      </div>
      <p class="text-sm text-slate-500">{{ meta }}</p>
    </div>

    <Button :variant="submitted ? 'outline' : 'navy'" class="w-full" :disabled="disabled" @click="$emit('open')">
      <component :is="submitted ? Eye : PenLine" class="w-4 h-4" />
      {{ actionLabel }}
    </Button>
  </div>
</template>
