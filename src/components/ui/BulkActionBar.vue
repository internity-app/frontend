<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { BULK_MAX_ITEMS } from '@/composables/Common/useBulkSelection';

defineProps<{
  count: number;
  limitReached?: boolean;
}>();

const emit = defineEmits<{
  (e: 'clear'): void;
}>();

const { t } = useI18n();
</script>

<template>
  <div v-if="count > 0" class="flex flex-wrap items-center gap-3 rounded-md border border-teal-200 bg-teal-50 px-4 py-3">
    <span class="text-sm font-semibold text-navy-internity">{{ t('ui.bulk.selected', { count }) }}</span>
    <span v-if="limitReached" class="text-xs text-slate-600">{{ t('ui.bulk.limitReached', { max: BULK_MAX_ITEMS }) }}</span>
    <div class="flex flex-wrap items-center gap-2 md:ml-auto">
      <slot />
      <Button type="button" variant="ghost" @click="emit('clear')">{{ t('ui.bulk.clear') }}</Button>
    </div>
  </div>
</template>
