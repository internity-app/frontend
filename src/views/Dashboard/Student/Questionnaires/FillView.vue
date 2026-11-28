<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
import { toast } from '@/lib/toast';
import QuestionAnswerForm, { type AnswerPayload } from '@/components/shared/question/QuestionAnswerForm.vue';
import { useStudentQuestionnaireDetailQuery } from '@/hooks/Student/Questionnaires/questionnaire.queries';
import { useSubmitStudentQuestionnaireMutation, useUpdateStudentQuestionnaireMutation } from '@/hooks/Student/Questionnaires/questionnaire.mutations';
import { useOwnPlacementOptionsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import { useAuthStore } from '@/lib/stores/auth';
import SubmittedNotice from '@/components/shared/question/SubmittedNotice.vue';
import { ClipboardList, Loader2 } from '@lucide/vue';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const questionnaireId = computed(() => Number(route.params.id));
const canSubmit = useAuthStore().hasPermission('questionnaire-responses:create');

const { placementForCompany } = useAuthStore().hasPermission('placements:read')
  ? useOwnPlacementOptionsQuery(['Active', 'Completed'])
  : { placementForCompany: () => undefined };
const queryPlacement = computed(() => {
  const parsed = Number(Array.isArray(route.query.placement) ? route.query.placement[0] : route.query.placement);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
});

const { data, isLoading } = useStudentQuestionnaireDetailQuery(questionnaireId, queryPlacement);
const questionnaire = computed(() => data.value?.data);
const placementId = computed(() => queryPlacement.value ?? placementForCompany(questionnaire.value?.company_id)?.placementId);

const submittedAnswers = computed<Record<number, string> | null>(() => {
  if (!questionnaire.value?.is_submitted) return null;
  const map: Record<number, string> = {};
  for (const answer of questionnaire.value.submitted_response?.answers ?? []) {
    map[answer.question_id] = answer.answer_text;
  }
  return map;
});

const { mutate: submitQuestionnaire, isPending: isSubmitting } = useSubmitStudentQuestionnaireMutation();
const { mutate: updateQuestionnaire, isPending: isUpdating } = useUpdateStudentQuestionnaireMutation();
const isPending = computed(() => isSubmitting.value || isUpdating.value);
const isEditing = ref(false);

const goBack = () => router.push({ name: 'student.feedbacks', query: { tab: 'questionnaires' } });

const handleCancel = () => {
  if (isEditing.value) {
    isEditing.value = false;
    return;
  }
  goBack();
};

const handleSubmit = (answers: AnswerPayload[]) => {
  if (!placementId.value) {
    toast.error(t('studentServices.questionnaires.fill.placementRequired'));
    return;
  }
  const payload = { company_questionnaire_id: questionnaireId.value, internship_placement_id: placementId.value, answers };
  if (isEditing.value) {
    updateQuestionnaire(payload, {
      onSuccess: () => {
        isEditing.value = false;
        goBack();
      },
    });
    return;
  }
  submitQuestionnaire(payload, { onSuccess: goBack });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="questionnaire?.title || t('studentServices.questionnaires.fill.fallbackTitle')"
      :subtitle="t('studentServices.questionnaires.fill.subtitle')"
      backUrl="/dashboard/student/feedbacks?tab=questionnaires"
      :icon="ClipboardList"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <DetailEmptyState
      v-else-if="!questionnaire"
      :icon="ClipboardList"
      :title="t('studentServices.questionnaires.fill.notFoundTitle')"
      :description="t('studentServices.questionnaires.fill.notFoundDescription')"
    />

    <template v-else>
      <SubmittedNotice
        v-if="questionnaire.is_submitted"
        :message="t('studentServices.questionnaires.fill.alreadySubmitted')"
        :can-edit="canSubmit"
        :is-editing="isEditing"
        :edit-hint="t('ui.question.editGraceHint')"
        @edit="isEditing = true"
        @cancel-edit="isEditing = false"
      />

      <QuestionAnswerForm
        :questions="questionnaire.questions"
        :submitted-answers="submittedAnswers"
        :edit-mode="isEditing"
        :is-pending="isPending"
        :submit-label="isEditing ? t('ui.question.saveChanges') : t('studentServices.questionnaires.fill.submit')"
        :can-submit="canSubmit"
        require-any-answer
        @submit="handleSubmit"
        @cancel="handleCancel"
      />
    </template>
  </div>
</template>
