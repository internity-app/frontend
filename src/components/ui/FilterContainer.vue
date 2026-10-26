<script setup lang="ts">
import { provide, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RotateCcw } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Props {
  hasActiveFilters?: boolean
  class?: string
  footerClass?: string
}

const { t } = useI18n()

const props = withDefaults(defineProps<Props>(), {
  hasActiveFilters: false,
})

const emit = defineEmits<{
  (e: 'reset'): void
}>()

const childFilterActive = ref(false)
// Filter di dalam container (misalnya periode PKL non-aktif) memanggil ini agar tombol reset muncul.
provide('filter-active', (active: boolean) => {
  childFilterActive.value = active
})
</script>

<template>
  <div :class="cn('rounded-lg border border-slate-200 bg-white p-4 shadow-sm space-y-3 flex flex-col', props.class)">
    <div class="w-full flex flex-col gap-3">
      <slot />
    </div>

    <div v-if="hasActiveFilters || childFilterActive" :class="cn('w-full pt-1 animate-in fade-in duration-200', props.footerClass)">
      <Button
        variant="outline"
        type="button"
        :title="t('ui.filters.resetTitle')"
        class="flex w-full items-center justify-center gap-1.5 rounded-md cursor-pointer"
        @click="emit('reset')"
      >
        <RotateCcw :size="13" />
        {{ t('ui.filters.reset') }}
      </Button>
    </div>
  </div>
</template>
