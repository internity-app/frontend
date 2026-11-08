<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useUpdateStudentGuidanceReportTitleMutation } from '@/hooks/Student/GuidanceEntries/guidanceEntry.mutations';
import { Loader2, Save, X } from '@lucide/vue';
import { GUIDANCE_REPORT_TITLE_MAX_LENGTH } from '@/types/Student/GuidanceEntries/guidanceEntry';

const props = defineProps<{
  open: boolean;
  currentTitle: string | null;
  placementId?: number;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const schema = computed(() => z.object({
  report_title: z
    .string({ required_error: t('guidanceJournal.reportTitle.validation.required') })
    .trim()
    .min(1, t('guidanceJournal.reportTitle.validation.required'))
    .max(GUIDANCE_REPORT_TITLE_MAX_LENGTH, t('guidanceJournal.reportTitle.validation.max', { max: GUIDANCE_REPORT_TITLE_MAX_LENGTH })),
}));

const { handleSubmit, resetForm } = useForm<{ report_title: string }>({
  validationSchema: schema,
  initialValues: { report_title: props.currentTitle ?? '' },
});

const { mutate: updateTitle, isPending } = useUpdateStudentGuidanceReportTitleMutation();

watch(() => props.open, (isOpen) => {
  if (isOpen) resetForm({ values: { report_title: props.currentTitle ?? '' } });
});

const onSubmit = handleSubmit((values) => {
  updateTitle(
    { report_title: values.report_title.trim(), internship_placement_id: props.placementId },
    { onSuccess: () => emit('update:open', false) },
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('guidanceJournal.reportTitle.title') }}</DialogTitle>
        <DialogDescription>
          {{ placementId ? t('guidanceJournal.reportTitle.descriptionSelected') : t('guidanceJournal.reportTitle.descriptionLatest') }}
        </DialogDescription>
      </DialogHeader>

      <form id="guidance-report-title-form" class="space-y-3" @submit.prevent="onSubmit">
        <FormField v-slot="{ componentField }" name="report_title">
          <FormItem>
            <FormLabel>{{ t('guidanceJournal.reportTitle.label') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" :placeholder="t('guidanceJournal.reportTitle.placeholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="guidance-report-title-form" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ t('common.actions.save') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
