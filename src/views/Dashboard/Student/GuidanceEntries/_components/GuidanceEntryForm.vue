<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save, X } from '@lucide/vue';
import { useAuthStore } from '@/stores/auth';
import { useOwnActivePlacementsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { GUIDANCE_NOTE_MAX_LENGTH } from '@/types/Student/GuidanceEntries/guidanceEntry';
import type { GuidanceEntry, GuidanceEntryPayload, UpdateGuidanceEntryPayload } from '@/types/Student/GuidanceEntries/guidanceEntry';

const props = defineProps<{
  entry?: GuidanceEntry | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'create', payload: GuidanceEntryPayload): void;
  (e: 'update', payload: UpdateGuidanceEntryPayload): void;
}>();

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();
const isEdit = computed(() => !!props.entry);

const toLocalDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const todayString = toLocalDate(new Date());

const { options: placementOptions, isLoading: isLoadingPlacements } = !props.entry && authStore.hasPermission('placements:read')
  ? useOwnActivePlacementsQuery()
  : { options: computed(() => []), isLoading: ref(false) };

const schema = computed(() => z.object({
  internship_placement_id: z.number().optional(),
  entry_date: z
    .string({ required_error: t('guidanceJournal.form.validation.dateRequired') })
    .min(1, t('guidanceJournal.form.validation.dateRequired'))
    .refine((value) => value <= todayString, t('guidanceJournal.form.validation.dateFuture')),
  student_note: z
    .string({ required_error: t('guidanceJournal.form.validation.noteRequired') })
    .trim()
    .min(1, t('guidanceJournal.form.validation.noteRequired'))
    .max(GUIDANCE_NOTE_MAX_LENGTH, t('guidanceJournal.form.validation.noteMax', { max: GUIDANCE_NOTE_MAX_LENGTH })),
}).superRefine((data, ctx) => {
  if (!isEdit.value && !data.internship_placement_id) {
    ctx.addIssue({ code: 'custom', path: ['internship_placement_id'], message: t('guidanceJournal.form.validation.placementRequired') });
  }
}));

interface GuidanceEntryFormValues {
  internship_placement_id?: number;
  entry_date: string;
  student_note: string;
}

const { handleSubmit, setFieldValue, setFieldError, values } = useForm<GuidanceEntryFormValues>({
  validationSchema: schema,
  initialValues: {
    entry_date: props.entry?.entry_date ?? todayString,
    student_note: props.entry?.student_note ?? '',
  },
});

const BACKEND_FIELDS = ['internship_placement_id', 'entry_date', 'student_note'] as const;

const applyBackendErrors = (error: AxiosError<ApiErrorResponse>) => {
  const backendErrors = error.response?.data?.errors;
  if (error.response?.status !== 422 || !backendErrors) return;
  for (const field of BACKEND_FIELDS) {
    const message = backendErrors[field]?.[0];
    if (message) setFieldError(field, message);
  }
};

defineExpose({ applyBackendErrors });

watch(
  placementOptions,
  (options) => {
    if (options.length > 0 && values.internship_placement_id === undefined) {
      setFieldValue('internship_placement_id', options[0].placementId);
    }
  },
  { immediate: true },
);

const showPlacementPicker = computed(() => !isEdit.value && placementOptions.value.length > 1);
const hasNoActivePlacement = computed(() => !isEdit.value && !isLoadingPlacements.value && placementOptions.value.length === 0);
const singlePlacementLabel = computed(() => (placementOptions.value.length === 1 ? placementOptions.value[0].label : ''));

const onSubmit = handleSubmit((formValues) => {
  const note = formValues.student_note.trim();

  if (isEdit.value) {
    emit('update', { entry_date: formValues.entry_date, student_note: note });
    return;
  }
  if (!formValues.internship_placement_id) return;
  emit('create', {
    internship_placement_id: formValues.internship_placement_id,
    entry_date: formValues.entry_date,
    student_note: note,
  });
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('guidanceJournal.form.sectionTitle') }}</h3>

      <div v-if="hasNoActivePlacement" class="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        {{ t('guidanceJournal.form.noActivePlacement') }}
      </div>

      <FormField v-if="showPlacementPicker" name="internship_placement_id">
        <FormItem>
          <FormLabel>{{ t('guidanceJournal.form.placement') }}</FormLabel>
          <Select
            :model-value="values.internship_placement_id ? String(values.internship_placement_id) : undefined"
            @update:model-value="(val) => setFieldValue('internship_placement_id', Number(val))"
          >
            <FormControl>
              <SelectTrigger class="w-full"><SelectValue :placeholder="t('guidanceJournal.form.placementPlaceholder')" /></SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem v-for="option in placementOptions" :key="option.placementId" :value="String(option.placementId)">{{ option.label }}</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      </FormField>

      <div v-else-if="entry?.company_name || singlePlacementLabel">
        <p class="text-xs text-slate-500">{{ t('guidanceJournal.form.placement') }}</p>
        <p class="text-sm font-semibold text-slate-700">{{ entry?.company_name || singlePlacementLabel }}</p>
      </div>

      <FormField v-slot="{ componentField }" name="entry_date">
        <FormItem>
          <FormLabel>{{ t('guidanceJournal.form.entryDate') }}</FormLabel>
          <FormControl>
            <DateInput v-bind="componentField" :max="todayString" class="w-full md:w-1/2" />
          </FormControl>
          <FormDescription>{{ t('guidanceJournal.form.entryDateHint') }}</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="student_note">
        <FormItem>
          <FormLabel>{{ t('guidanceJournal.form.studentNote') }}</FormLabel>
          <FormControl>
            <Textarea v-bind="componentField" rows="6" :placeholder="t('guidanceJournal.form.studentNotePlaceholder')" />
          </FormControl>
          <FormDescription>{{ t('guidanceJournal.form.noteCount', { count: values.student_note?.length ?? 0, max: GUIDANCE_NOTE_MAX_LENGTH }) }}</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'student.guidance-entries' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending || hasNoActivePlacement">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? t('guidanceJournal.form.submitEdit') : t('guidanceJournal.form.submitCreate') }}
      </Button>
    </div>
  </form>
</template>
