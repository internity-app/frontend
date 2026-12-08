<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
import { toast } from '@/lib/toast';
import QuestionAnswerForm, { type AnswerPayload } from '@/components/shared/question/QuestionAnswerForm.vue';
import { useStudentFeedbackDetailQuery } from '@/hooks/Student/Feedbacks/feedback.queries';
import { useSubmitStudentFeedbackMutation, useUpdateStudentFeedbackMutation } from '@/hooks/Student/Feedbacks/feedback.mutations';
import { useOwnPlacementOptionsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import { useAuthStore } from '@/lib/stores/auth';
import SubmittedNotice from '@/components/shared/question/SubmittedNotice.vue';
import { ClipboardCheck, Loader2 } from '@lucide/vue';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const feedbackId = computed(() => Number(route.params.id));
const canSubmit = useAuthStore().hasPermission('feedback-responses:create');

const { options: placementOptions } = useAuthStore().hasPermission('placements:read') ? useOwnPlacementOptionsQuery(['Active', 'Completed']) : { options: computed(() => []) };
const queryPlacement = computed(() => {
  const parsed = Number(Array.isArray(route.query.placement) ? route.query.placement[0] : route.query.placement);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
});

const surveyPeriodId = ref<number | undefined>(undefined);
const placementId = computed(() =>
  placementOptions.value.find((option) => option.periodId === surveyPeriodId.value)?.placementId
  ?? queryPlacement.value
  ?? placementOptions.value.find((option) => option.status === 'Active')?.placementId
  ?? placementOptions.value[placementOptions.value.length - 1]?.placementId
);

const { data, isLoading } = useStudentFeedbackDetailQuery(feedbackId, placementId);
const feedback = computed(() => data.value?.data);
const canEditResponse = computed(() => canSubmit && (feedback.value?.submitted_response?.can_edit ?? true));
watch(feedback, (value) => { surveyPeriodId.value = value?.internship_period_id; }, { immediate: true });

const submittedAnswers = computed<Record<number, string> | null>(() => {
  if (!feedback.value?.is_submitted) return null;
  const map: Record<number, string> = {};
  for (const answer of feedback.value.submitted_response?.answers ?? []) {
    map[answer.question_id] = answer.answer_text;
  }
  return map;
});

const { mutate: submitFeedback, isPending: isSubmitting } = useSubmitStudentFeedbackMutation();
const { mutate: updateFeedback, isPending: isUpdating } = useUpdateStudentFeedbackMutation();
const isPending = computed(() => isSubmitting.value || isUpdating.value);
const isEditing = ref(false);

const goBack = () => router.push({ name: 'student.feedbacks' });

const handleCancel = () => {
  if (isEditing.value) {
    isEditing.value = false;
    return;
  }
  goBack();
};

const handleSubmit = (answers: AnswerPayload[]) => {
  if (!placementId.value) {
    toast.error(t('studentServices.feedbacks.fill.placementRequired'));
    return;
  }
  const payload = { school_feedback_id: feedbackId.value, internship_placement_id: placementId.value, answers };
  if (isEditing.value) {
    updateFeedback(payload, {
      onSuccess: () => {
        isEditing.value = false;
        goBack();
      },
    });
    return;
  }
  submitFeedback(payload, { onSuccess: goBack });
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

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <DetailEmptyState
      v-else-if="!feedback"
      :icon="ClipboardCheck"
      :title="t('studentServices.feedbacks.fill.notFoundTitle')"
      :description="t('studentServices.feedbacks.fill.notFoundDescription')"
    />

    <template v-else>
      <SubmittedNotice
        v-if="feedback.is_submitted"
        :message="t('studentServices.feedbacks.fill.alreadySubmitted')"
        :can-edit="canEditResponse"
        :is-editing="isEditing"
        :edit-hint="t('ui.question.editGraceHint')"
        @edit="isEditing = true"
        @cancel-edit="isEditing = false"
      />

      <QuestionAnswerForm
        :questions="feedback.questions"
        :submitted-answers="submittedAnswers"
        :edit-mode="isEditing"
        :is-pending="isPending"
        :submit-label="isEditing ? t('ui.question.saveChanges') : t('studentServices.feedbacks.fill.submit')"
        :can-submit="canSubmit"
        @submit="handleSubmit"
        @cancel="handleCancel"
      />
    </template>
  </div>
</template>
