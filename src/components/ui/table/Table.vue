<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { Loader2 } from "@lucide/vue"
import { cn } from "@/lib/utils"

const props = defineProps<{
  class?: HTMLAttributes["class"]
  loading?: boolean
}>()
</script>

<template>
  <div data-slot="table-container" class="relative w-full overflow-auto">
    <div v-if="loading" class="absolute inset-0 z-10 flex items-center justify-center bg-white/50 backdrop-blur-sm">
      <Loader2 class="h-8 w-8 animate-spin text-teal-internity" />
    </div>
    <table data-slot="table" :class="cn('w-full caption-bottom text-sm', props.class)">
      <slot />
    </table>
  </div>
</template>
