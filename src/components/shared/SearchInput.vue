<script setup lang="ts">
import { Search } from '@lucide/vue';
import { Input } from '@/components/ui/input';

defineProps<{
  placeholder?: string;
}>();

const model = defineModel<string>({ default: '' });
</script>

<template>
  <div class="relative">
    <Search class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
    <Input v-model="model" class="pl-9" :placeholder="placeholder" :aria-label="placeholder" />
  </div>
</template>
