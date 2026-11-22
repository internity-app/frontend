<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DetailSection } from '@/components/ui/detail';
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

const { handleSubmit, values } = useZodForm<{ supervisor_advice: string }>({
  schema,
  initialValues: { supervisor_advice: '' },
});

const { mutate: signEntry, isPending } = useSignSchoolGuidanceEntryMutation();

const onSubmit = handleSubmit((formValues) => {
  signEntry({ id: props.entryId, payload: { supervisor_advice: formValues.supervisor_advice.trim() } });
});
</script>

<template>
  <DetailSection :title="t('guidanceJournal.sign.title')" :description="t('guidanceJournal.sign.description')" :icon="PenLine">
    <form class="space-y-4" @submit.prevent="onSubmit">
      <div class="space-y-2">
        <Label>{{ t('guidanceJournal.sign.advice') }}</Label>
        <Textarea v-model="values.supervisor_advice" rows="5" :placeholder="t('guidanceJournal.sign.advicePlaceholder')" />
        <p class="text-xs text-slate-500">{{ t('guidanceJournal.form.noteCount', { count: values.supervisor_advice?.length ?? 0, max: GUIDANCE_NOTE_MAX_LENGTH }) }}</p>
      </div>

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
