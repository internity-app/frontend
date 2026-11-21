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
import { useCompanyFeedbackDetailQuery } from '@/hooks/Company/FeedbackResponses/feedbackResponse.queries';
import { useSubmitCompanyFeedbackResponseMutation, useUpdateCompanyFeedbackResponseMutation } from '@/hooks/Company/FeedbackResponses/feedbackResponse.mutations';
import { useAllocationsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { useAuthStore } from '@/stores/auth';
import SubmittedNotice from '@/components/ui/question/SubmittedNotice.vue';
import { PenLine, Loader2, Save, X } from '@lucide/vue';
import type { FeedbackQuestion } from '@/types/School/Feedbacks/feedback';
import type { AllocationFilters } from '@/types/Company/Allocations/allocation';

const { t, te } = useI18n();
const route = useRoute();
const router = useRouter();
const feedbackId = computed(() => Number(route.params.id));

const selectedPlacementId = ref<number | undefined>(undefined);
const { data: feedbackData, isLoading: isLoadingFeedback } = useCompanyFeedbackDetailQuery(feedbackId, selectedPlacementId);
const feedback = computed(() => feedbackData.value?.data);

/**
 * Backend menolak pengisian bila periode survei berbeda dari periode penempatan, jadi pilihan dibatasi ke periode survei.
 */
const allocationSearch = ref('');
const allocationFilters = computed<AllocationFilters>(() => ({
  status: 'Active',
  per_page: 20,
  search: allocationSearch.value || undefined,
  internship_period_id: feedback.value?.internship_period_id,
}));
const { data: allocationsData, isLoading: isLoadingAllocations, isFetching: isFetchingAllocations } = useAuthStore().hasPermission('mentor-allocations:read')
  ? useAllocationsQuery(allocationFilters)
  : { data: ref(undefined), isLoading: ref(false), isFetching: ref(false) };
const allocationOptions = computed(() => (allocationsData.value?.data?.data ?? []).map((pl) => ({
  value: pl.id,
  label: `${pl.student?.full_name || '-'} - ${pl.company_branch?.name || t('companyAssessment.feedbackResponses.fill.mainBranch')}`
})));

const questions = computed<FeedbackQuestion[]>(() => feedback.value?.questions ?? []);
/**
 * Sebelum siswa dipilih, backend menghitung status terkirim dari respons mana pun milik user
 * sehingga bisa menampilkan jawaban siswa lain.
 */
const isSubmitted = computed(() => !!selectedPlacementId.value && !!feedback.value?.is_submitted);
const canSubmit = useAuthStore().hasPermission('feedback-responses:create');

const submittedAnswers = computed(() => {
  const map: Record<number, string> = {};
  if (!isSubmitted.value) return map;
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
      ? z.string({ required_error: t('companyAssessment.feedbackResponses.validation.answerRequired') }).trim().min(1, t('companyAssessment.feedbackResponses.validation.answerRequired'))
      : z.string().optional();
  }
  return z.object({
      internship_placement_id: z.number({ required_error: t('companyAssessment.feedbackResponses.validation.studentRequired'), invalid_type_error: t('companyAssessment.feedbackResponses.validation.studentRequired') }).int().min(1, t('companyAssessment.feedbackResponses.validation.studentRequired')),
      answers: z.object(shape),
    });
});

const { handleSubmit, setFieldValue, setValues } = useForm({
  validationSchema: schema,
  initialValues: { answers: {} },
});

const { mutate: submitResponse, isPending: isSubmitting } = useSubmitCompanyFeedbackResponseMutation();
const { mutate: updateResponse, isPending: isUpdating } = useUpdateCompanyFeedbackResponseMutation();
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
        router.push({ name: 'company.feedback-responses' });
      },
    });
    return;
  }

  submitResponse(
    payload,
    { onSuccess: () => router.push({ name: 'company.feedback-responses' }) },
  );
});

const handlePlacementChange = (val: string | number | null) => {
  const id = val === null ? undefined : Number(val);
  selectedPlacementId.value = id;
  isEditing.value = false;
  setValues({ internship_placement_id: id, answers: {} });
};

const questionTypeLabel = (type: string) => {
  const key = `companyAssessment.feedbackResponses.questionType.${type}`;
  return te(key) ? t(key) : type;
};

const scaleLabel = (value: string) => {
  const key = `companyAssessment.feedbackResponses.scale.${value}`;
  return te(key) ? t(key) : value;
};

const setAnswer = (questionId: number, val: unknown) => {
  setFieldValue(`answers.${answerKey(questionId)}`, String(val));
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="feedback?.title || t('companyAssessment.feedbackResponses.fill.defaultTitle')"
      :subtitle="t('companyAssessment.feedbackResponses.fill.subtitle')"
      backUrl="/dashboard/company/feedback-responses"
      :icon="PenLine"
    />

    <div v-if="isLoadingFeedback && !feedback" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else-if="feedback" @submit.prevent="onSubmit" class="space-y-6">
      <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
        <FormField v-slot="{ componentField }" name="internship_placement_id">
          <FormItem>
            <FormLabel>{{ t('companyAssessment.feedbackResponses.fill.studentLabel') }}</FormLabel>
            <FormControl>
              <AsyncSelect
                v-model:search="allocationSearch"
                :model-value="componentField.modelValue ?? null"
                :options="allocationOptions"
                :loading="isFetchingAllocations"
                :placeholder="t('companyAssessment.feedbackResponses.fill.studentPlaceholder')"
                @update:model-value="handlePlacementChange"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        <p v-if="isLoadingAllocations" class="text-xs text-slate-500">{{ t('companyAssessment.feedbackResponses.fill.loadingStudents') }}</p>
        <p class="text-xs text-slate-500">{{ t('companyAssessment.feedbackResponses.fill.studentHint') }}</p>
      </div>

      <SubmittedNotice
        v-if="isSubmitted"
        :message="t('companyAssessment.feedbackResponses.fill.submittedNotice')"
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
                <Textarea v-bind="componentField" rows="4" :placeholder="t('companyAssessment.feedbackResponses.fill.answerPlaceholder')" />
              </FormControl>
            </template>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-2 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="isEditing ? (isEditing = false) : router.push({ name: 'company.feedback-responses' })">
          <X class="w-4 h-4 " />
          {{ isSubmitted && !isEditing ? t('common.actions.back') : t('common.actions.cancel') }}
        </Button>
        <Button v-if="(!isSubmitted || isEditing) && canSubmit" type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          {{ isEditing ? t('ui.question.saveChanges') : t('companyAssessment.feedbackResponses.fill.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>