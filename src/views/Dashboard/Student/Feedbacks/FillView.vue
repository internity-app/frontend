<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import QuestionAnswerForm, { type AnswerPayload } from '@/components/ui/question/QuestionAnswerForm.vue';
import { useStudentFeedbackDetailQuery } from '@/hooks/Student/Feedbacks/feedback.queries';
import { useSubmitStudentFeedbackMutation } from '@/hooks/Student/Feedbacks/feedback.mutations';
import { useOwnPlacementOptionsQuery } from '@/hooks/Dashboard/ownPlacement.queries';
import { useAuthStore } from '@/stores/auth';
import { CheckCircle2, ClipboardCheck, Loader2 } from 'lucide-vue-next';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const feedbackId = computed(() => Number(route.params.id));

const { options: placementOptions } = useAuthStore().hasPermission('placements:read') ? useOwnPlacementOptionsQuery(['Active', 'Completed']) : { options: computed(() => []) };
const queryPlacement = computed(() => {
  const parsed = Number(Array.isArray(route.query.placement) ? route.query.placement[0] : route.query.placement);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
});

/**
 * Backend menolak penempatan yang periodenya berbeda dari periode survei, jadi penempatan dipilih yang sama periodenya.
 */
const surveyPeriodId = ref<number | undefined>(undefined);
const placementId = computed(() =>
  queryPlacement.value
  ?? placementOptions.value.find((option) => option.periodId === surveyPeriodId.value)?.placementId
  ?? placementOptions.value[0]?.placementId
);

const { data, isLoading } = useStudentFeedbackDetailQuery(feedbackId, placementId);
const feedback = computed(() => data.value?.data);
watch(feedback, (value) => { surveyPeriodId.value = value?.internship_period_id; }, { immediate: true });

const submittedAnswers = computed<Record<number, string> | null>(() => {
  if (!feedback.value?.is_submitted) return null;
  const map: Record<number, string> = {};
  for (const answer of feedback.value.submitted_response?.answers ?? []) {
    map[answer.question_id] = answer.answer_text;
  }
  return map;
});

const { mutate: submitFeedback, isPending } = useSubmitStudentFeedbackMutation();

const goBack = () => router.push({ name: 'student.feedbacks' });

const handleSubmit = (answers: AnswerPayload[]) => {
  if (!placementId.value) return;
  submitFeedback(
    { school_feedback_id: feedbackId.value, internship_placement_id: placementId.value, answers },
    { onSuccess: goBack }
  );
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="feedback?.title || t('studentServices.feedbacks.fill.fallbackTitle')"
      :subtitle="t('studentServices.feedbacks.fill.subtitle')"
      backUrl="/dashboard/student/feedbacks"
      :icon="ClipboardCheck"
    />

    <div v-if="isLoading || !feedback" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <template v-else>
      <div v-if="feedback.is_submitted" class="flex items-center gap-3 rounded-md border border-teal-internity bg-white p-4 text-sm text-navy-internity">
        <CheckCircle2 class="w-5 h-5 text-teal-internity" />
        <span>{{ t('studentServices.feedbacks.fill.alreadySubmitted') }}</span>
      </div>

      <QuestionAnswerForm
        :questions="feedback.questions"
        :submitted-answers="submittedAnswers"
        :is-pending="isPending"
        :submit-label="t('studentServices.feedbacks.fill.submit')"
        @submit="handleSubmit"
        @cancel="goBack"
      />
    </template>
  </div>
</template>
