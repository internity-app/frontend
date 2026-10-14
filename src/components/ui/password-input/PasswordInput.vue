<script setup lang="ts">
import { ref } from "vue"
import type { HTMLAttributes } from "vue"
import { useI18n } from "vue-i18n"
import { Eye, EyeOff } from "lucide-vue-next"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

defineOptions({ inheritAttrs: false })

const { t } = useI18n()

const props = defineProps<{
  modelValue?: string | number | null
  disabled?: boolean
  class?: HTMLAttributes["class"]
}>()

const emits = defineEmits<{
  (e: "update:modelValue", payload: string | number): void
}>()

const isVisible = ref(false)
</script>

<template>
  <div class="relative w-full">
    <Input
      v-bind="$attrs"
      :model-value="props.modelValue"
      :disabled="props.disabled"
      :type="isVisible ? 'text' : 'password'"
      :class="cn(props.class, 'pr-10')"
      @update:model-value="emits('update:modelValue', $event)"
    />
    <button
      type="button"
      class="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-navy-internity disabled:pointer-events-none disabled:opacity-50"
      :disabled="props.disabled"
      :aria-label="isVisible ? t('ui.password.hide') : t('ui.password.show')"
      :aria-pressed="isVisible"
      @click="isVisible = !isVisible"
    >
      <EyeOff v-if="isVisible" class="w-4 h-4" />
      <Eye v-else class="w-4 h-4" />
    </button>
  </div>
</template>
