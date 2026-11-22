<script setup lang="ts">
import type { Component } from 'vue';
import { FileText } from '@lucide/vue';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';

defineProps<{
  title: string;
  subtitle?: string;
  backUrl?: string;
  icon?: Component;
}>();
</script>

<template>
  <SubpageHeader :title="title" :subtitle="subtitle ?? ''" :back-url="backUrl" :icon="icon ?? FileText">
    <template v-if="$slots.actions" #action>
      <div class="flex flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </template>
  </SubpageHeader>
</template>
