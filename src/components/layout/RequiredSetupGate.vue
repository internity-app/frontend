<script setup lang="ts">
import { useRouter } from 'vue-router';
import type { RouteLocationRaw } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { ClipboardList } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';

const props = defineProps<{
  step: { id: string; to: RouteLocationRaw; current: number; total: number };
}>();

const router = useRouter();
const { t } = useI18n();
</script>

<template>
  <div class="flex flex-col items-center justify-center text-center gap-4 py-16 px-6 bg-white rounded-2xl border border-slate-200 shadow-sm">
    <div class="flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 text-slate-500">
      <ClipboardList class="w-8 h-8" />
    </div>
    <div class="space-y-1 max-w-md">
      <p v-if="props.step.total > 1" class="text-xs font-semibold text-slate-500">
        {{ t('layout.requiredSetup.progress', { current: props.step.current, total: props.step.total }) }}
      </p>
      <h2 class="text-lg font-bold text-navy-internity">{{ t(`layout.requiredSetup.steps.${props.step.id}.title`) }}</h2>
      <p class="text-sm text-slate-500">{{ t(`layout.requiredSetup.steps.${props.step.id}.description`) }}</p>
    </div>
    <Button @click="router.push(props.step.to)">
      {{ t(`layout.requiredSetup.steps.${props.step.id}.action`) }}
    </Button>
  </div>
</template>
