<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight } from '@lucide/vue'

const { t } = useI18n()

const props = defineProps<{
  pageIndex?: number
  pageCount?: number
  canPreviousPage?: boolean
  canNextPage?: boolean
  totalData?: number
  perPage?: number
  isLoading?: boolean
  flush?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:pageIndex', value: number): void
  (e: 'update:perPage', value: number): void
}>()

const startData = computed(() => {
  if (!props.totalData || props.totalData === 0) return 0
  return ((props.pageIndex || 1) - 1) * (props.perPage || 10) + 1
})

const endData = computed(() => {
  if (!props.totalData || props.totalData === 0) return 0
  return Math.min((props.pageIndex || 1) * (props.perPage || 10), props.totalData)
})

const pageItems = computed<Array<number | null>>(() => {
  const last = props.pageCount || 1
  const current = props.pageIndex || 1
  const wanted = [...new Set([1, last, current - 1, current, current + 1])].filter((page) => page >= 1 && page <= last).sort((a, b) => a - b)
  return wanted.flatMap((page, index) => (index > 0 && page - wanted[index - 1] > 1 ? [null, page] : [page]))
})
</script>

<template>
  <div v-if="pageCount !== undefined" :class="['flex flex-col sm:flex-row items-center justify-between gap-4', flush ? 'border-t px-4 py-3' : 'pt-4']">
    <div class="flex-1 text-sm text-slate-500">
      <i18n-t v-if="totalData !== undefined" keypath="ui.table.showing" tag="span" scope="global">
        <template #range><b class="text-navy-internity">{{ startData }}-{{ endData }}</b></template>
        <template #total><b class="text-navy-internity">{{ totalData }}</b></template>
      </i18n-t>
    </div>

    <div class="flex flex-wrap items-center gap-4 sm:gap-6">
      <div class="flex items-center space-x-2">
        <span class="text-sm text-slate-500">{{ t('ui.table.show') }}</span>
        <Select
          :model-value="perPage?.toString() || '10'"
          :disabled="isLoading"
          @update:model-value="(val) => emit('update:perPage', Number(val))"
        >
          <SelectTrigger class="h-8 w-20">
            <SelectValue :placeholder="perPage?.toString() || '10'" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10</SelectItem>
            <SelectItem value="20">20</SelectItem>
            <SelectItem value="50">50</SelectItem>
            <SelectItem value="100">100</SelectItem>
          </SelectContent>
        </Select>
        <span class="text-sm text-slate-500">{{ t('ui.table.perPage') }}</span>
      </div>

      <nav class="flex items-center gap-1.5" :aria-label="t('ui.table.page', { page: pageIndex, count: pageCount || 1 })">
        <Button
          variant="outline"
          size="icon-sm"
          :title="t('ui.table.previous')"
          :disabled="!canPreviousPage || isLoading"
          @click="emit('update:pageIndex', (pageIndex || 1) - 1)"
        >
          <ChevronLeft />
        </Button>
        <template v-for="(page, index) in pageItems" :key="page ?? `gap-${index}`">
          <span v-if="page === null" class="px-1 text-sm text-slate-400">…</span>
          <Button
            v-else
            :variant="page === (pageIndex || 1) ? 'navy' : 'outline'"
            size="icon-sm"
            :aria-current="page === (pageIndex || 1) ? 'page' : undefined"
            :disabled="isLoading"
            @click="page !== (pageIndex || 1) && emit('update:pageIndex', page)"
          >
            {{ page }}
          </Button>
        </template>
        <Button
          variant="outline"
          size="icon-sm"
          :title="t('ui.table.next')"
          :disabled="!canNextPage || isLoading"
          @click="emit('update:pageIndex', (pageIndex || 1) + 1)"
        >
          <ChevronRight />
        </Button>
      </nav>
    </div>
  </div>
</template>
