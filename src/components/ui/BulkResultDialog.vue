<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { BulkEntity, BulkResult } from '@/types/api';

const props = defineProps<{
  open: boolean;
  title: string;
  entity: BulkEntity;
  result: BulkResult | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const skipped = computed(() => props.result?.skipped ?? []);
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ title }}</DialogTitle>
        <DialogDescription>
          {{ t('ui.bulk.summary', { processed: result?.processed_count ?? 0, skipped: skipped.length }) }}
        </DialogDescription>
      </DialogHeader>

      <div v-if="skipped.length > 0" class="space-y-2 py-2">
        <p class="text-sm font-semibold text-navy-internity">{{ t('ui.bulk.skipped', { count: skipped.length }) }}</p>
        <ul class="space-y-1 text-sm text-slate-600 max-h-60 overflow-y-auto">
          <li v-for="item in skipped" :key="item.id">
            {{ t('ui.bulk.item', { entity: t(`ui.bulk.entities.${entity}`), id: item.id, reason: item.reason }) }}
          </li>
        </ul>
      </div>

      <div class="flex justify-end mt-4">
        <Button variant="navy" @click="emit('update:open', false)">{{ t('ui.bulk.close') }}</Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
