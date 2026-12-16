<script setup lang="ts">
import { computed, type HTMLAttributes } from 'vue'
import { CheckboxIndicator, CheckboxRoot } from 'reka-ui'
import { Check, Minus } from '@lucide/vue'
import { cn } from '@/lib/utils'

const props = withDefaults(defineProps<{
  modelValue?: boolean | 'indeterminate'
  indeterminate?: boolean
  disabled?: boolean
  id?: string
  name?: string
  value?: string
  required?: boolean
  class?: HTMLAttributes['class']
}>(), {
  modelValue: false,
  indeterminate: false,
  disabled: false,
  id: undefined,
  name: undefined,
  value: undefined,
  required: false,
  class: undefined,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const resolvedValue = computed<boolean | 'indeterminate'>(() =>
  props.indeterminate ? 'indeterminate' : props.modelValue,
)

const handleUpdate = (next: boolean | 'indeterminate') => {
  emit('update:modelValue', next === true)
}
</script>

<template>
  <CheckboxRoot
    :id="id"
    data-slot="checkbox"
    :model-value="resolvedValue"
    :disabled="disabled"
    :name="name"
    :value="value"
    :required="required"
    :class="
      cn(
        'peer inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded border border-slate-300 bg-white text-white shadow-xs transition-[background-color,border-color,box-shadow] outline-none hover:border-teal-internity focus-visible:border-teal-internity focus-visible:ring-3 focus-visible:ring-teal-internity/25 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-teal-internity data-[state=checked]:bg-teal-internity data-[state=indeterminate]:border-teal-internity data-[state=indeterminate]:bg-teal-internity',
        props.class,
      )
    "
    @update:model-value="handleUpdate"
  >
    <CheckboxIndicator
      data-slot="checkbox-indicator"
      class="flex items-center justify-center text-current"
    >
      <Minus v-if="resolvedValue === 'indeterminate'" class="size-3 stroke-3" />
      <Check v-else class="size-3 stroke-3" />
    </CheckboxIndicator>
  </CheckboxRoot>
</template>
