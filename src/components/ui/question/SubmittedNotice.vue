<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { CheckCircle2 } from 'lucide-vue-next';

defineProps<{
  message: string;
}>();

const { t } = useI18n();
</script>

<template>
  <div class="flex items-start gap-4 rounded-lg border border-teal-internity/20 bg-teal-internity/5 p-4">
    <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-soft-internity text-teal-dark-internity">
      <CheckCircle2 class="size-5" />
    </span>
    <div class="space-y-0.5">
      <p class="text-sm font-bold text-navy-internity">{{ t('ui.question.submittedTitle') }}</p>
      <p class="text-sm text-slate-600">{{ message }}</p>
    </div>
  </div>
</template>
