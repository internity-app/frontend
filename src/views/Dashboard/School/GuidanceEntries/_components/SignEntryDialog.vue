<script setup lang="ts">
import { computed, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useSignSchoolGuidanceEntryMutation } from '@/hooks/School/GuidanceEntries/guidanceEntry.mutations';
import { Loader2, PenLine, X } from '@lucide/vue';
import { GUIDANCE_NOTE_MAX_LENGTH } from '@/types/Student/GuidanceEntries/guidanceEntry';

const props = defineProps<{
  open: boolean;
  entryId: number | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const schema = computed(() => z.object({
  supervisor_advice: z
    .string({ error: t('guidanceJournal.sign.validation.adviceRequired') })
    .trim()
    .min(1, t('guidanceJournal.sign.validation.adviceRequired'))
    .max(GUIDANCE_NOTE_MAX_LENGTH, t('guidanceJournal.sign.validation.adviceMax', { max: GUIDANCE_NOTE_MAX_LENGTH })),
}));

const { handleSubmit, resetForm, values } = useZodForm<{ supervisor_advice: string }>({
  schema,
  initialValues: { supervisor_advice: '' },
});

const { mutate: signEntry, isPending } = useSignSchoolGuidanceEntryMutation();

watch(() => props.open, (isOpen) => {
  if (isOpen) resetForm({ values: { supervisor_advice: '' } });
});

const onSubmit = handleSubmit((formValues) => {
  if (props.entryId === null) return;
  signEntry(
    { id: props.entryId, payload: { supervisor_advice: formValues.supervisor_advice.trim() } },
    { onSuccess: () => emit('update:open', false) },
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('guidanceJournal.sign.title') }}</DialogTitle>
        <DialogDescription>{{ t('guidanceJournal.sign.description') }}</DialogDescription>
      </DialogHeader>

      <form id="guidance-sign-form" class="space-y-3" @submit.prevent="onSubmit">
        <div class="space-y-2">
          <Label>{{ t('guidanceJournal.sign.advice') }}</Label>
          <Textarea v-model="values.supervisor_advice" rows="4" :placeholder="t('guidanceJournal.sign.advicePlaceholder')" />
          <p class="text-xs text-slate-500">{{ t('guidanceJournal.form.noteCount', { count: values.supervisor_advice?.length ?? 0, max: GUIDANCE_NOTE_MAX_LENGTH }) }}</p>
        </div>
        <p class="text-xs text-slate-500">
          {{ t('guidanceJournal.sign.signatureHint') }}
          <RouterLink :to="{ name: 'settings', query: { tab: 'signature' } }" class="text-teal-internity hover:underline" @click="emit('update:open', false)">
            {{ t('guidanceJournal.sign.signatureLink') }}
          </RouterLink>
        </p>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="guidance-sign-form" variant="navy" :disabled="isPending || entryId === null">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <PenLine v-else class="w-4 h-4" />
          {{ t('guidanceJournal.sign.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
