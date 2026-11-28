<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Star } from '@lucide/vue';
import { SCALE_VALUES } from '@/lib/domain/question';

const { t } = useI18n();
const scaleLabel = (value: string) => t(`ui.question.scale.${value}`);

const props = defineProps<{
  modelValue?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const selected = computed(() => (props.modelValue ? Number(props.modelValue) : 0));

const select = (value: string) => {
  if (props.disabled) return;
  emit('update:modelValue', value);
};
</script>

<template>
  <div class="space-y-2">
    <div class="grid grid-cols-5 gap-2" role="radiogroup">
      <button
        v-for="value in SCALE_VALUES"
        :key="value"
        type="button"
        role="radio"
        :aria-checked="modelValue === value"
        :disabled="disabled"
        class="flex flex-col items-center gap-1 rounded-md border px-1 py-2 transition-colors"
        :class="[
          modelValue === value ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white',
          disabled ? 'cursor-default' : 'cursor-pointer hover:bg-slate-50',
        ]"
        @click="select(value)"
      >
        <Star
          class="w-5 h-5"
          :class="Number(value) <= selected ? 'text-amber-500 fill-amber-500' : 'text-slate-300'"
        />
        <span class="text-sm font-bold text-navy-internity">{{ value }}</span>
      </button>
    </div>
    <div class="flex items-center justify-between text-xs text-slate-500">
      <span>1 - {{ scaleLabel('1') }}</span>
      <span v-if="modelValue" class="font-semibold text-teal-internity">{{ scaleLabel(modelValue) }}</span>
      <span>5 - {{ scaleLabel('5') }}</span>
    </div>
  </div>
</template>
