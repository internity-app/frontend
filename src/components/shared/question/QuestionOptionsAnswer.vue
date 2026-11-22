<script setup lang="ts">
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

defineProps<{
  modelValue?: string;
  options: string[];
  disabled?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const letter = (index: number) => String.fromCharCode(65 + (index % 26));
</script>

<template>
  <RadioGroup
    :model-value="modelValue"
    :disabled="disabled"
    class="grid grid-cols-1 gap-2"
    @update:model-value="(val) => emit('update:modelValue', String(val))"
  >
    <label
      v-for="(option, index) in options"
      :key="option"
      class="flex items-center gap-3 rounded-md border px-3 py-2.5 transition-colors"
      :class="[
        modelValue === option ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white',
        disabled ? 'cursor-default' : 'cursor-pointer hover:bg-slate-50',
      ]"
    >
      <RadioGroupItem :value="option" />
      <span class="flex items-center justify-center w-6 h-6 shrink-0 rounded-full bg-slate-100 text-xs font-bold text-slate-600">
        {{ letter(index) }}
      </span>
      <span class="text-sm text-slate-700">{{ option }}</span>
    </label>
  </RadioGroup>
</template>
