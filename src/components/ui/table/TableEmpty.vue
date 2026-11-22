<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { useI18n } from "vue-i18n"
import { reactiveOmit } from "@vueuse/core"
import { Inbox } from "@lucide/vue"
import { cn } from "@/lib/utils"
import TableCell from "./TableCell.vue"
import TableRow from "./TableRow.vue"

const props = withDefaults(defineProps<{
  class?: HTMLAttributes["class"]
  colspan?: number
}>(), {
  colspan: 100,
})

const { t } = useI18n()
const delegatedProps = reactiveOmit(props, "class")
</script>

<template>
  <TableRow>
    <TableCell
      :class="
        cn(
          'h-32 p-4 whitespace-nowrap align-middle text-center text-sm text-slate-500',
          props.class,
        )
      "
      v-bind="delegatedProps"
    >
      <div class="flex flex-col items-center justify-center gap-2">
        <Inbox class="mb-2 h-10 w-10 text-slate-300" />
        <slot>
          <span>{{ t('ui.table.noData') }}</span>
        </slot>
      </div>
    </TableCell>
  </TableRow>
</template>
