<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Loader2, Trash2 } from '@lucide/vue';
import { Button } from '@/components/ui/button';

defineProps<{
  count: number;
  isDeleting: boolean;
}>();

const emit = defineEmits<{
  (e: 'cancel'): void;
  (e: 'delete'): void;
}>();

const { t } = useI18n();
</script>

<template>
  <div class="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3">
    <p class="min-w-0 text-sm text-slate-600">
      <span class="font-semibold text-navy-internity">{{ t('chats.window.selectedCount', { count }) }}</span>
      <span v-if="count === 0" class="block text-xs text-slate-400 sm:ml-1 sm:inline">{{ t('chats.window.selectHint') }}</span>
    </p>
    <div class="flex shrink-0 items-center gap-2">
      <Button type="button" variant="outline" @click="emit('cancel')">{{ t('common.actions.cancel') }}</Button>
      <Button type="button" variant="destructive" :disabled="count === 0 || isDeleting" @click="emit('delete')">
        <Loader2 v-if="isDeleting" class="animate-spin" />
        <Trash2 v-else />
        {{ t('common.actions.delete') }}
      </Button>
    </div>
  </div>
</template>
