<script setup lang="ts">
import type { CheckboxRootEmits, CheckboxRootProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { CheckboxIndicator, CheckboxRoot, useForwardPropsEmits } from 'reka-ui'
import { Check, Minus } from '@lucide/vue'
import { cn } from '@/lib/utils'

const props = defineProps<CheckboxRootProps & { class?: HTMLAttributes['class'] }>()
const emits = defineEmits<CheckboxRootEmits>()

const delegatedProps = reactiveOmit(props, 'class')
const forwarded = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
  <CheckboxRoot
    data-slot="checkbox"
    v-bind="forwarded"
    :class="
      cn(
        'peer inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded border border-slate-300 bg-white text-white shadow-xs transition-[background-color,border-color,box-shadow] outline-none hover:border-teal-internity focus-visible:border-teal-internity focus-visible:ring-3 focus-visible:ring-teal-internity/25 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-teal-internity data-[state=checked]:bg-teal-internity data-[state=indeterminate]:border-teal-internity data-[state=indeterminate]:bg-teal-internity',
        props.class,
      )
    "
  >
    <CheckboxIndicator
      data-slot="checkbox-indicator"
      class="flex items-center justify-center text-current"
    >
      <Minus v-if="props.modelValue === 'indeterminate'" class="size-3 stroke-3" />
      <Check v-else class="size-3 stroke-3" />
    </CheckboxIndicator>
  </CheckboxRoot>
</template>
