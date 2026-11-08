<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useBatchSignSchoolGuidanceEntriesMutation } from '@/hooks/School/GuidanceEntries/guidanceEntry.mutations';
import { Loader2, PenLine, X } from '@lucide/vue';
import { GUIDANCE_NOTE_MAX_LENGTH } from '@/types/Student/GuidanceEntries/guidanceEntry';
import type { BatchSignGuidanceEntriesResult } from '@/types/School/GuidanceEntries/guidanceEntry';

const props = defineProps<{
  open: boolean;
  entryIds: number[];
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'signed'): void;
}>();

const { t } = useI18n();

const schema = computed(() => z.object({
  supervisor_advice: z
    .string()
    .trim()
    .max(GUIDANCE_NOTE_MAX_LENGTH, t('guidanceJournal.sign.validation.adviceMax', { max: GUIDANCE_NOTE_MAX_LENGTH })),
}));

const { handleSubmit, resetForm, values } = useForm<{ supervisor_advice: string }>({
  validationSchema: schema,
  initialValues: { supervisor_advice: '' },
});

const { mutate: batchSign, isPending } = useBatchSignSchoolGuidanceEntriesMutation();
const result = ref<BatchSignGuidanceEntriesResult | null>(null);

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    result.value = null;
    resetForm({ values: { supervisor_advice: '' } });
  }
});

const onSubmit = handleSubmit((formValues) => {
  const advice = formValues.supervisor_advice.trim();
  batchSign(
    { entry_ids: props.entryIds, supervisor_advice: advice || null },
    {
      onSuccess: (res) => {
        result.value = res.data;
        emit('signed');
      },
    },
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('guidanceJournal.batchSign.title') }}</DialogTitle>
        <DialogDescription>
          {{ result ? t('guidanceJournal.batchSign.doneDescription') : t('guidanceJournal.batchSign.description', { count: entryIds.length }) }}
        </DialogDescription>
      </DialogHeader>

      <div v-if="result" class="space-y-2 rounded-md border border-teal-200 bg-teal-50 p-4 text-sm">
        <p class="font-bold text-navy-internity">
          {{ t('guidanceJournal.batchSign.result', { signed: result.signed_count, total: result.total_requested }) }}
        </p>
        <p v-if="result.signed_count < result.total_requested" class="text-xs text-slate-600">
          {{ t('guidanceJournal.batchSign.skippedHint') }}
        </p>
      </div>

      <form v-else id="guidance-batch-sign-form" class="space-y-3" @submit.prevent="onSubmit">
        <FormField v-slot="{ componentField }" name="supervisor_advice">
          <FormItem>
            <FormLabel>{{ t('guidanceJournal.batchSign.advice') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="4" :placeholder="t('guidanceJournal.batchSign.advicePlaceholder')" />
            </FormControl>
            <FormDescription>{{ t('guidanceJournal.form.noteCount', { count: values.supervisor_advice?.length ?? 0, max: GUIDANCE_NOTE_MAX_LENGTH }) }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>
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
          {{ result ? t('guidanceJournal.batchSign.close') : t('common.actions.cancel') }}
        </Button>
        <Button v-if="!result" type="submit" form="guidance-batch-sign-form" variant="navy" :disabled="isPending || entryIds.length === 0">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <PenLine v-else class="w-4 h-4" />
          {{ t('guidanceJournal.batchSign.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
