<script setup lang="ts">
import { computed } from 'vue'
import { renderSVG } from 'uqr'

const props = defineProps<{
  value: string
  alt: string
}>()

const src = computed(() => `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(props.value, { border: 2 }))}`)
</script>

<template>
  <img :src="src" :alt="alt" class="aspect-square w-full rounded-xl bg-white" />
</template>
