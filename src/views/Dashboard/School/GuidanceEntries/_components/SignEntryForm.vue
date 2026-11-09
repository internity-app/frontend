<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { DetailSection } from '@/components/ui/detail';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useSignSchoolGuidanceEntryMutation } from '@/hooks/School/GuidanceEntries/guidanceEntry.mutations';
import { Loader2, PenLine } from '@lucide/vue';
import { GUIDANCE_NOTE_MAX_LENGTH } from '@/types/Student/GuidanceEntries/guidanceEntry';

const props = defineProps<{
  entryId: number;
}>();

const { t } = useI18n();

const schema = computed(() => z.object({
  supervisor_advice: z
    .string({ required_error: t('guidanceJournal.sign.validation.adviceRequired') })
    .trim()
    .min(1, t('guidanceJournal.sign.validation.adviceRequired'))
    .max(GUIDANCE_NOTE_MAX_LENGTH, t('guidanceJournal.sign.validation.adviceMax', { max: GUIDANCE_NOTE_MAX_LENGTH })),
}));

const { handleSubmit, setFieldError, values } = useForm<{ supervisor_advice: string }>({
  validationSchema: schema,
  initialValues: { supervisor_advice: '' },
});

const { mutate: signEntry, isPending } = useSignSchoolGuidanceEntryMutation();

const onSubmit = handleSubmit((formValues) => {
  signEntry(
    { id: props.entryId, payload: { supervisor_advice: formValues.supervisor_advice.trim() } },
    {
      onError: (error) => {
        const message = error.response?.data?.errors?.supervisor_advice?.[0];
        if (error.response?.status === 422 && message) setFieldError('supervisor_advice', message);
      },
    },
  );
});
</script>

<template>
  <DetailSection :title="t('guidanceJournal.sign.title')" :description="t('guidanceJournal.sign.description')" :icon="PenLine">
    <form class="space-y-4" @submit.prevent="onSubmit">
      <FormField v-slot="{ componentField }" name="supervisor_advice">
        <FormItem>
          <FormLabel>{{ t('guidanceJournal.sign.advice') }}</FormLabel>
          <FormControl>
            <Textarea v-bind="componentField" rows="5" :placeholder="t('guidanceJournal.sign.advicePlaceholder')" />
          </FormControl>
          <FormDescription>{{ t('guidanceJournal.form.noteCount', { count: values.supervisor_advice?.length ?? 0, max: GUIDANCE_NOTE_MAX_LENGTH }) }}</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>

      <p class="text-xs text-slate-500">
        {{ t('guidanceJournal.sign.signatureHint') }}
        <RouterLink :to="{ name: 'settings', query: { tab: 'signature' } }" class="text-teal-internity hover:underline">
          {{ t('guidanceJournal.sign.signatureLink') }}
        </RouterLink>
      </p>

      <div class="flex justify-end">
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <PenLine v-else class="w-4 h-4" />
          {{ t('guidanceJournal.sign.submit') }}
        </Button>
      </div>
    </form>
  </DetailSection>
</template>
