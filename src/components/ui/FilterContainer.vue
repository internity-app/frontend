<script setup lang="ts">
import { provide, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RotateCcw } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Props {
  hasActiveFilters?: boolean
  /** Tanpa bingkai kartu; dipakai di slot `toolbar` milik BaseTable. */
  embedded?: boolean
  class?: string
  footerClass?: string
}

const { t } = useI18n()

const props = withDefaults(defineProps<Props>(), {
  hasActiveFilters: false,
  embedded: false,
})

const emit = defineEmits<{
  (e: 'reset'): void
}>()

const childFilterActive = ref(false)
/** Filter di dalam container (misalnya periode PKL non-aktif) memanggil ini agar tombol reset muncul. */
provide('filter-active', (active: boolean) => {
  childFilterActive.value = active
})
</script>

<template>
  <div :class="cn('flex flex-col gap-4', embedded ? '' : 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5', props.class)">
    <!-- Setiap anak langsung slot default adalah satu filter; susunan kolomnya diatur di sini (lihat .filter-grid di style.css). -->
    <div class="filter-grid">
      <slot />
    </div>

    <!-- Pesan di bawah filter, misalnya galat rentang tanggal. -->
    <div v-if="$slots.messages" class="flex flex-col gap-1">
      <slot name="messages" />
    </div>

    <div v-if="hasActiveFilters || childFilterActive" :class="cn('w-full animate-in fade-in duration-200', props.footerClass)">
      <Button
        variant="outline"
        type="button"
        :title="t('ui.filters.resetTitle')"
        class="flex w-full items-center justify-center gap-1.5 cursor-pointer"
        @click="emit('reset')"
      >
        <RotateCcw :size="13" />
        {{ t('ui.filters.reset') }}
      </Button>
    </div>
  </div>
</template>
