<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { FileText, Paperclip, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'

const props = withDefaults(defineProps<{
  modelValue?: File[]
  accept?: string
  hint?: string
  maxFiles?: number
  disabled?: boolean
}>(), {
  accept: 'image/jpeg,image/png,application/pdf',
  hint: undefined,
  maxFiles: undefined,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: File[]): void
}>()

const { t } = useI18n()

const inputRef = ref<HTMLInputElement | null>(null)
const files = computed(() => props.modelValue ?? [])

const openPicker = () => inputRef.value?.click()

const isSingle = computed(() => props.maxFiles === 1)

const onChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const picked = Array.from(input.files ?? [])
  if (picked.length > 0) emit('update:modelValue', isSingle.value ? [picked[0]] : [...files.value, ...picked])
  input.value = ''
}

const removeAt = (index: number) => {
  emit('update:modelValue', files.value.filter((_, i) => i !== index))
}

const formatSize = (size: number) => (size >= 1024 * 1024 ? `${(size / (1024 * 1024)).toFixed(1)} MB` : `${Math.ceil(size / 1024)} KB`)
</script>

<template>
  <div class="space-y-3">
    <input ref="inputRef" type="file" :accept="accept" :multiple="!isSingle" class="hidden" :disabled="disabled" @change="onChange" />

    <button
      type="button"
      class="flex w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition-colors hover:border-teal-internity hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
      :disabled="disabled"
      @click="openPicker"
    >
      <Paperclip class="w-7 h-7 text-teal-internity" />
      <span class="text-sm font-semibold text-navy-internity">{{ t('ui.file.pick') }}</span>
      <span class="text-xs text-slate-500">{{ hint || t('ui.file.hint') }}</span>
    </button>

    <ul v-if="files.length" class="space-y-2">
      <li v-for="(file, index) in files" :key="`${file.name}-${file.size}-${index}`" class="flex items-center gap-3 rounded-md border border-slate-200 bg-white px-3 py-2">
        <FileText class="w-5 h-5 shrink-0 text-slate-400" />
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium text-slate-700" :title="file.name">{{ file.name }}</p>
          <p class="text-xs text-slate-400">{{ formatSize(file.size) }}</p>
        </div>
        <Button type="button" size="icon" variant="destructive" :title="t('ui.file.remove')" :disabled="disabled" @click="removeAt(index)">
          <X class="w-4 h-4" />
        </Button>
      </li>
    </ul>
    <p v-if="maxFiles && !isSingle" class="text-xs text-slate-500">{{ t('ui.file.count', { count: files.length, max: maxFiles }) }}</p>
  </div>
</template>
