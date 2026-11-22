<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Ban, Loader2, X } from '@lucide/vue';
import type { Certificate } from '@/types/School/Certificates/certificate';

const props = defineProps<{
  open: boolean;
  certificate: Certificate | null;
  isPending?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'confirm', reason: string): void;
}>();

const { t } = useI18n();

const schema = computed(() => z.object({
  reason: z
    .string({ required_error: t('ui.certificate.revokeDialog.validation.required') })
    .trim()
    .min(5, t('ui.certificate.revokeDialog.validation.min'))
    .max(500, t('ui.certificate.revokeDialog.validation.max')),
}));

const { handleSubmit, resetForm, values } = useZodForm<{ reason: string }>({
  schema,
  initialValues: { reason: '' },
});

watch(() => props.open, (isOpen) => {
  if (isOpen) resetForm({ values: { reason: '' } });
});

const onSubmit = handleSubmit((formValues) => {
  emit('confirm', formValues.reason.trim());
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('ui.certificate.revokeDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('ui.certificate.revokeDialog.description', { number: certificate?.certificate_number || '-' }) }}
        </DialogDescription>
      </DialogHeader>

      <form id="revoke-certificate-form" class="space-y-4" @submit.prevent="onSubmit">
        <div class="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700 leading-relaxed">
          {{ t('ui.certificate.revokeDialog.warning') }}
        </div>

        <div class="space-y-2">
          <Label>
            {{ t('ui.certificate.revokeDialog.reasonLabel') }}
            <span class="text-red-500">*</span>
          </Label>
          <Textarea
            v-model="values.reason"
            rows="3"
            maxlength="500"
            :placeholder="t('ui.certificate.revokeDialog.reasonPlaceholder')"
          />
          <p class="text-sm text-muted-foreground">
            {{ t('ui.certificate.revokeDialog.characters', { count: values.reason?.length ?? 0, max: 500 }) }}
          </p>
        </div>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="revoke-certificate-form" variant="destructive" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Ban v-else class="w-4 h-4" />
          {{ t('ui.certificate.revokeDialog.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
