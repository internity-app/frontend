<script setup lang="ts" generic="TData, TValue">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  FlexRender,
  getCoreRowModel,
  useVueTable,
  type ColumnDef,
} from '@tanstack/vue-table'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, Loader2, Inbox } from '@lucide/vue'

const { t } = useI18n()

const props = defineProps<{
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  isLoading?: boolean
  pageIndex?: number
  pageCount?: number
  canPreviousPage?: boolean
  canNextPage?: boolean
  totalData?: number
  perPage?: number
  /** Tanpa border, sudut, dan bayangan sendiri; dipakai saat tabel sudah berada di dalam kartu (mis. DetailSection tanpa padding). */
  flush?: boolean
  /** Judul kecil di atas toolbar, misalnya pada tab. */
  title?: string
}>()

const emit = defineEmits<{
  (e: 'update:pageIndex', value: number): void
  (e: 'update:perPage', value: number): void
}>()

const table = useVueTable({
  get data() { return props.data },
  get columns() { return props.columns },
  getCoreRowModel: getCoreRowModel(),
  manualPagination: true,
})

const startData = computed(() => {
  if (!props.totalData || props.totalData === 0) return 0
  return ((props.pageIndex || 1) - 1) * (props.perPage || 10) + 1
})

const endData = computed(() => {
  if (!props.totalData || props.totalData === 0) return 0
  return Math.min((props.pageIndex || 1) * (props.perPage || 10), props.totalData)
})

/** Nomor halaman yang ditampilkan: halaman pertama, terakhir, dan tetangga halaman aktif; celahnya diganti `null` (elipsis). */
const pageItems = computed<Array<number | null>>(() => {
  const last = props.pageCount || 1
  const current = props.pageIndex || 1
  const wanted = [...new Set([1, last, current - 1, current, current + 1])].filter((page) => page >= 1 && page <= last).sort((a, b) => a - b)
  return wanted.flatMap((page, index) => (index > 0 && page - wanted[index - 1] > 1 ? [null, page] : [page]))
})
</script>

<template>
  <div :class="['relative bg-white', flush ? 'overflow-hidden' : 'rounded-2xl border border-slate-200 p-4 shadow-sm md:p-5']">
    <div v-if="!flush && (title || $slots.toolbar || $slots.actions)" class="mb-4 flex flex-col gap-4">
      <h3 v-if="title" class="text-lg font-bold text-navy-internity">{{ title }}</h3>
      <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div v-if="$slots.toolbar" class="min-w-0 flex-1">
          <slot name="toolbar" />
        </div>
        <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2 lg:ml-auto">
          <slot name="actions" />
        </div>
      </div>
    </div>

    <div :class="['relative', flush ? '' : 'overflow-hidden rounded-xl border border-slate-200']">
      <!-- Loading Overlay -->
      <div v-if="isLoading" class="absolute inset-0 z-10 bg-white/50 backdrop-blur-sm flex items-center justify-center">
        <Loader2 class="h-8 w-8 animate-spin text-teal-internity" />
      </div>

      <Table>
        <TableHeader class="bg-slate-50">
          <TableRow v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
            <TableHead v-for="header in headerGroup.headers" :key="header.id" class="text-slate-600 font-semibold uppercase tracking-wider text-xs">
              <FlexRender
                v-if="!header.isPlaceholder"
                :render="header.column.columnDef.header"
                :props="header.getContext()"
              />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <template v-if="table.getRowModel().rows?.length">
            <TableRow
              v-for="row in table.getRowModel().rows"
              :key="row.id"
              :data-state="row.getIsSelected() ? 'selected' : undefined"
              class="hover:bg-slate-50 transition-colors"
            >
              <TableCell v-for="cell in row.getVisibleCells()" :key="cell.id">
                <FlexRender
                  :render="cell.column.columnDef.cell"
                  :props="cell.getContext()"
                />
              </TableCell>
            </TableRow>
          </template>
          <template v-else-if="!isLoading">
            <TableRow>
              <TableCell :colspan="columns.length" class="h-32 text-center text-slate-500">
                <div class="flex flex-col items-center justify-center gap-2">
                  <Inbox class="w-10 h-10 text-slate-300 mb-2" />
                    <span>{{ t('ui.table.noData') }}</span>
                </div>
              </TableCell>
            </TableRow>
          </template>
        </TableBody>
      </Table>
    </div>

    <!-- Pagination Controls -->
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
            @update:model-value="(val) => emit('update:perPage', Number(val))"
            :disabled="isLoading"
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
  </div>
</template>
