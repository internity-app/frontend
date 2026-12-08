<script setup lang="ts">
import type { Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { AlignLeft, ListChecks, Star } from '@lucide/vue';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

type QuestionKind = 'Essay' | 'Options' | 'Scale';

interface TypeCard {
  value: QuestionKind;
  icon: Component;
}

const { t } = useI18n();

defineProps<{
  modelValue?: QuestionKind;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: QuestionKind): void;
}>();

const TYPES: TypeCard[] = [
  { value: 'Essay', icon: AlignLeft },
  { value: 'Options', icon: ListChecks },
  { value: 'Scale', icon: Star },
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
      v-for="type in TYPES"
      :key="type.value"
      class="flex items-start gap-3 rounded-md border p-3 transition-colors"
      :class="[
        disabled ? 'cursor-not-allowed opacity-75' : 'cursor-pointer',
        modelValue === type.value ? 'border-teal-internity bg-teal-50' : (disabled ? 'border-slate-200 bg-white' : 'border-slate-200 bg-white hover:bg-slate-50'),
      ]"
    >
      <RadioGroupItem :value="type.value" class="mt-1" />
      <div class="flex flex-col gap-0.5">
        <span class="flex items-center gap-2 text-sm font-bold text-navy-internity">
          <component :is="type.icon" class="w-4 h-4 text-teal-internity" />
          {{ t(`ui.question.types.${type.value}.title`) }}
        </span>
        <span class="text-xs text-slate-500">{{ t(`ui.question.types.${type.value}.description`) }}</span>
      </div>
    </label>
  </RadioGroup>
</template>
