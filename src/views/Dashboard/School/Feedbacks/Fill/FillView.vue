<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import QuestionOptionsAnswer from '@/components/ui/question/QuestionOptionsAnswer.vue';
import QuestionScaleAnswer from '@/components/ui/question/QuestionScaleAnswer.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useFillableFeedbackDetailQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { useSubmitFeedbackResponseMutation, useUpdateFeedbackResponseMutation } from '@/hooks/School/Feedbacks/feedback.mutations';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAuthStore } from '@/stores/auth';
import SubmittedNotice from '@/components/ui/question/SubmittedNotice.vue';
import { PenLine, Loader2, Save, X } from '@lucide/vue';
import type { FeedbackQuestion } from '@/types/School/Feedbacks/feedback';
import { getPlacementLocation } from '@/lib/display';
import type { PlacementFilters } from '@/types/School/Placements/placement';

const { t, te } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const feedbackId = computed(() => Number(route.params.id));

const questionTypeLabel = (type: string) => (te(`schoolFeedback.feedbacks.questionType.${type}`) ? t(`schoolFeedback.feedbacks.questionType.${type}`) : type);
const scaleLabel = (value: string | undefined) => (value !== undefined && te(`schoolFeedback.feedbacks.scale.${value}`) ? t(`schoolFeedback.feedbacks.scale.${value}`) : value);

const selectedPlacementId = ref<number | undefined>(undefined);
const { data: feedbackData, isLoading: isLoadingFeedback } = useFillableFeedbackDetailQuery(feedbackId, selectedPlacementId);
const feedback = computed(() => feedbackData.value?.data);

/**
 * Backend menolak pengisian bila periode survei berbeda dari periode penempatan, jadi pilihan dibatasi ke periode survei.
 * Endpoint hanya menerima satu status, jadi Active dan Completed disaring di sini.
 */
const placementSearch = ref('');
const placementFilters = computed<PlacementFilters>(() => ({
  per_page: 20,
  search: placementSearch.value || undefined,
  internship_period_id: feedback.value?.internship_period_id,
}));
const { data: placementsData, isLoading: isLoadingPlacements, isFetching: isFetchingPlacements } = authStore.hasPermission('placements:read')
  ? usePlacementsQuery(placementFilters)
  : { data: ref(undefined), isLoading: ref(false), isFetching: ref(false) };
const placementOptions = computed(() => (placementsData.value?.data?.data ?? []).filter((pl) => pl.status === 'Active' || pl.status === 'Completed'));
const placementSelectOptions = computed(() => placementOptions.value.map((pl) => ({
  value: pl.id,
  label: `${pl.student?.full_name || '-'} - ${getPlacementLocation(pl).title}`
})));

const questions = computed<FeedbackQuestion[]>(() => feedback.value?.questions ?? []);
const isSubmitted = computed(() => !!selectedPlacementId.value && !!feedback.value?.is_submitted);
const canSubmit = computed(() => authStore.hasPermission('feedback-responses:create'));

const submittedAnswers = computed(() => {
  const map: Record<number, string> = {};
  for (const a of feedback.value?.submitted_response?.answers ?? []) {
    map[a.question_id] = a.answer_text;
  }
  return map;
});

const answerKey = (id: number) => `q${id}`;

const schema = computed(() => {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const q of questions.value) {
    shape[answerKey(q.id)] = q.is_required
      ? z.string({ required_error: t('schoolFeedback.feedbacks.fill.validation.answerRequired') }).trim().min(1, t('schoolFeedback.feedbacks.fill.validation.answerRequired'))
      : z.string().optional();
  }
  return (
    z.object({
      internship_placement_id: z.number({ required_error: t('schoolFeedback.common.placementRequired'), invalid_type_error: t('schoolFeedback.common.placementRequired') }).int().min(1, t('schoolFeedback.common.placementRequired')),
      answers: z.object(shape).refine(
        (a) => Object.values(a).some((v) => typeof v === 'string' && v.trim() !== ''),
        { message: t('schoolFeedback.feedbacks.fill.validation.atLeastOne') },
      ),
    })
  );
});

const { handleSubmit, setFieldValue, setValues, errors } = useForm({
  validationSchema: schema,
  initialValues: { answers: {} },
});

const { mutate: submitResponse, isPending: isSubmitting } = useSubmitFeedbackResponseMutation();
const { mutate: updateResponse, isPending: isUpdating } = useUpdateFeedbackResponseMutation();
const isPending = computed(() => isSubmitting.value || isUpdating.value);
const isEditing = ref(false);

const enterEditMode = () => {
  if (!selectedPlacementId.value) return;
  const prefilled: Record<string, string> = {};
  for (const [id, text] of Object.entries(submittedAnswers.value)) {
    prefilled[answerKey(Number(id))] = text;
  }
  setValues({ internship_placement_id: selectedPlacementId.value, answers: prefilled });
  isEditing.value = true;
};

const onSubmit = handleSubmit((values) => {
  const answers = questions.value
    .map((q) => ({ question_id: q.id, answer_text: String((values.answers as Record<string, string | undefined>)[answerKey(q.id)] ?? '').trim() }))
    .filter((a) => a.answer_text !== '');

  const payload = { school_feedback_id: feedbackId.value, internship_placement_id: values.internship_placement_id, answers };
  if (isEditing.value) {
    updateResponse(payload, {
      onSuccess: () => {
        isEditing.value = false;
        router.push({ name: 'school.feedbacks.fill' });
      },
    });
    return;
  }

  submitResponse(
    payload,
    { onSuccess: () => router.push({ name: 'school.feedbacks.fill' }) },
  );
});

const handlePlacementChange = (val: string | number | null) => {
  const id = val === null ? undefined : Number(val);
  selectedPlacementId.value = id;
  isEditing.value = false;
  setValues({ internship_placement_id: id, answers: {} });
};

const setAnswer = (questionId: number, val: unknown) => {
  setFieldValue(`answers.${answerKey(questionId)}`, String(val));
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="feedback?.title || t('schoolFeedback.feedbacks.fill.form.defaultTitle')"
      :subtitle="t('schoolFeedback.feedbacks.fill.form.subtitle')"
      backUrl="/dashboard/school/feedbacks/fill"
      :icon="PenLine"
    />

    <div v-if="isLoadingFeedback && !feedback" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else-if="feedback" @submit.prevent="onSubmit" class="space-y-6">
      <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
        <FormField v-slot="{ componentField }" name="internship_placement_id">
          <FormItem>
            <FormLabel>{{ t('schoolFeedback.common.placementLabel') }}</FormLabel>
            <FormControl>
              <AsyncSelect
                v-model:search="placementSearch"
                :model-value="componentField.modelValue ?? null"
                :options="placementSelectOptions"
                :loading="isFetchingPlacements"
                :placeholder="t('schoolFeedback.feedbacks.fill.form.studentPlaceholder')"
                @update:model-value="handlePlacementChange"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        <p v-if="isLoadingPlacements" class="text-xs text-slate-500">{{ t('schoolFeedback.feedbacks.fill.form.loadingStudents') }}</p>
        <p v-else-if="placementOptions.length === 0 && !placementSearch" class="text-xs text-slate-500">{{ t('schoolFeedback.feedbacks.fill.form.noStudents') }}</p>
      </div>

      <div v-if="!selectedPlacementId" class="bg-white rounded-md border shadow-sm p-6 text-sm text-slate-500">
        {{ t('schoolFeedback.feedbacks.fill.form.selectFirst') }}
      </div>

      <template v-else>
      <SubmittedNotice
        v-if="isSubmitted"
        :message="t('schoolFeedback.feedbacks.fill.form.submittedNotice')"
        :can-edit="canSubmit"
        :is-editing="isEditing"
        :edit-hint="t('ui.question.editGraceHint')"
        @edit="enterEditMode"
        @cancel-edit="isEditing = false"
      />

      <div v-for="(q, idx) in questions" :key="q.id" class="bg-white rounded-md border shadow-sm p-5 space-y-3">
        <div class="flex items-start justify-between gap-3">
          <p class="text-sm font-bold text-navy-internity">
            {{ idx + 1 }}. {{ q.question }}
            <span v-if="q.is_required" class="text-red-600">*</span>
          </p>
          <Badge variant="outline">{{ questionTypeLabel(q.question_type) }}</Badge>
        </div>

        <p
          v-if="isSubmitted && !isEditing"
          class="text-sm text-slate-700 rounded-md bg-slate-50 border border-slate-200 px-3 py-2 whitespace-pre-line"
        >
          {{ q.question_type === 'Scale' ? scaleLabel(submittedAnswers[q.id]) : submittedAnswers[q.id] }}
        </p>

        <FormField v-else v-slot="{ componentField }" :name="`answers.${answerKey(q.id)}`">
          <FormItem>
            <template v-if="q.question_type === 'Options'">
              <QuestionOptionsAnswer
                :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
                :options="q.options ?? []"
                @update:model-value="(val) => setAnswer(q.id, val)"
              />
            </template>

            <template v-else-if="q.question_type === 'Scale'">
              <QuestionScaleAnswer
                :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
                @update:model-value="(val) => setAnswer(q.id, val)"
              />
            </template>

            <template v-else>
              <FormControl>
                <Textarea v-bind="componentField" rows="4" :placeholder="t('schoolFeedback.feedbacks.fill.form.answerPlaceholder')" />
              </FormControl>
            </template>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
      <p v-if="(!isSubmitted || isEditing) && errors.answers" class="text-sm text-red-500">{{ errors.answers }}</p>
      </template>

      <div class="pt-2 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="isEditing ? (isEditing = false) : router.push({ name: 'school.feedbacks.fill' })">
          <X class="w-4 h-4 " />
          {{ isSubmitted && !isEditing ? t('schoolFeedback.common.back') : t('schoolFeedback.common.cancel') }}
        </Button>
        <Button v-if="(!isSubmitted || isEditing) && canSubmit" type="submit" variant="navy" :disabled="isPending || !selectedPlacementId">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          {{ isEditing ? t('ui.question.saveChanges') : t('schoolFeedback.feedbacks.fill.form.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
