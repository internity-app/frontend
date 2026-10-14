<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Smartphone } from 'lucide-vue-next';

const { t } = useI18n();
</script>

<template>
  <div class="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
    <div class="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
      <Smartphone class="w-8 h-8" />
    </div>
    <h2 class="text-xl font-bold text-navy-internity">{{ t('studentAttendance.attendances.mobileOnly.title') }}</h2>
    <p class="max-w-md text-sm text-slate-500">
      {{ t('studentAttendance.attendances.mobileOnly.description') }}
    </p>
  </div>
</template>
