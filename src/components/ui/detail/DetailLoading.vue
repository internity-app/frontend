<script setup lang="ts">
import { useI18n } from 'vue-i18n';

withDefaults(defineProps<{
  sections?: number;
}>(), {
  sections: 2,
});

const { t } = useI18n();
</script>

<template>
  <div class="space-y-6" role="status" :aria-label="t('common.state.loading')">
    <div class="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div class="flex items-center gap-4 p-5">
        <div class="size-14 shrink-0 rounded-full bg-slate-100"></div>
        <div class="w-full space-y-3">
          <div class="h-5 w-2/3 rounded bg-slate-100"></div>
          <div class="h-3 w-1/3 rounded bg-slate-100"></div>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-slate-200 px-5 py-4 md:grid-cols-4">
        <div v-for="item in 4" :key="item" class="space-y-2">
          <div class="h-3 w-16 rounded bg-slate-100"></div>
          <div class="h-4 w-4/5 rounded bg-slate-100"></div>
        </div>
      </div>
    </div>

    <div v-for="index in sections" :key="index" class="animate-pulse overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div class="border-b border-slate-200 px-5 py-3.5">
        <div class="h-4 w-40 rounded bg-slate-100"></div>
      </div>
      <div class="grid grid-cols-1 gap-x-8 gap-y-5 p-5 md:grid-cols-2">
        <div v-for="field in 4" :key="field" class="space-y-2">
          <div class="h-3 w-24 rounded bg-slate-100"></div>
          <div class="h-4 w-4/5 rounded bg-slate-100"></div>
        </div>
      </div>
    </div>
  </div>
</template>
