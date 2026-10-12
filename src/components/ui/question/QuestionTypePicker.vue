<script setup lang="ts">
import type { Component } from 'vue';
import { AlignLeft, ListChecks, Star } from 'lucide-vue-next';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

type QuestionKind = 'Essay' | 'Options' | 'Scale';

interface TypeCard {
  value: QuestionKind;
  title: string;
  description: string;
  icon: Component;
}

defineProps<{
  modelValue?: QuestionKind;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: QuestionKind): void;
}>();

const TYPES: TypeCard[] = [
  { value: 'Essay', title: 'Esai', description: 'Jawaban berupa teks bebas', icon: AlignLeft },
  { value: 'Options', title: 'Pilihan Ganda', description: 'Pilih satu dari beberapa opsi', icon: ListChecks },
  { value: 'Scale', title: 'Skala 1-5', description: 'Penilaian dari sangat kurang hingga sangat baik', icon: Star },
];

const onChange = (value: unknown) => {
  emit('update:modelValue', String(value) as QuestionKind);
};
</script>

<template>
  <RadioGroup
    :model-value="modelValue"
    :disabled="disabled"
    class="grid grid-cols-1 sm:grid-cols-3 gap-3"
    @update:model-value="onChange"
  >
    <label
      v-for="t in TYPES"
      :key="t.value"
      class="flex items-start gap-3 rounded-md border p-3 cursor-pointer transition-colors"
      :class="modelValue === t.value ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
    >
      <RadioGroupItem :value="t.value" class="mt-1" />
      <div class="flex flex-col gap-0.5">
        <span class="flex items-center gap-2 text-sm font-bold text-navy-internity">
          <component :is="t.icon" class="w-4 h-4 text-teal-internity" />
          {{ t.title }}
        </span>
        <span class="text-xs text-slate-500">{{ t.description }}</span>
      </div>
    </label>
  </RadioGroup>
</template>
