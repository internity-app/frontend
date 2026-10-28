<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { BatchCertificateResult } from '@/types/School/Certificates/certificate';

const props = defineProps<{
  open: boolean;
  kind: 'generate' | 'sign';
  result: BatchCertificateResult | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const skippedEntries = computed(() => Object.entries(props.result?.skipped ?? {}));
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t(`schoolPlacement.certificates.batch.result.${kind}Title`) }}</DialogTitle>
        <DialogDescription>
          {{ t('schoolPlacement.certificates.batch.result.summary', { processed: result?.total_processed ?? 0, requested: result?.total_requested ?? 0 }) }}
        </DialogDescription>
      </DialogHeader>

      <div v-if="skippedEntries.length > 0" class="space-y-2 py-2">
        <p class="text-sm font-semibold text-navy-internity">{{ t('schoolPlacement.certificates.batch.result.skipped', { count: skippedEntries.length }) }}</p>
        <ul class="space-y-1 text-sm text-slate-600 max-h-60 overflow-y-auto">
          <li v-for="[id, reason] in skippedEntries" :key="id">
            {{ t(`schoolPlacement.certificates.batch.result.${kind}Item`, { id, reason }) }}
          </li>
        </ul>
      </div>

      <div class="flex justify-end mt-4">
        <Button variant="navy" @click="emit('update:open', false)">{{ t('schoolPlacement.certificates.batch.result.close') }}</Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
