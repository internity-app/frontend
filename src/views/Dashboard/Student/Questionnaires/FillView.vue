<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import QuestionAnswerForm, { type AnswerPayload } from '@/components/ui/question/QuestionAnswerForm.vue';
import { useStudentQuestionnaireDetailQuery } from '@/hooks/Student/Questionnaires/questionnaire.queries';
import { useSubmitStudentQuestionnaireMutation } from '@/hooks/Student/Questionnaires/questionnaire.mutations';
import { useOwnPlacementOptionsQuery } from '@/hooks/Dashboard/ownPlacement.queries';
import { useAuthStore } from '@/stores/auth';
import { CheckCircle2, ClipboardList, Loader2 } from 'lucide-vue-next';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const questionnaireId = computed(() => Number(route.params.id));

const { options: placementOptions } = useAuthStore().hasPermission('placements:read') ? useOwnPlacementOptionsQuery() : { options: computed(() => []) };
const placementId = computed(() => placementOptions.value[0]?.placementId);

const { data, isLoading } = useStudentQuestionnaireDetailQuery(questionnaireId);
const questionnaire = computed(() => data.value?.data);

const submittedAnswers = computed<Record<number, string> | null>(() => {
  if (!questionnaire.value?.is_submitted) return null;
  const map: Record<number, string> = {};
  for (const answer of questionnaire.value.submitted_response?.answers ?? []) {
    map[answer.question_id] = answer.answer_text;
  }
  return map;
});

const { mutate: submitQuestionnaire, isPending } = useSubmitStudentQuestionnaireMutation();

const goBack = () => router.push({ name: 'student.feedbacks', query: { tab: 'questionnaires' } });

const handleSubmit = (answers: AnswerPayload[]) => {
  if (!placementId.value) return;
  submitQuestionnaire(
    { company_questionnaire_id: questionnaireId.value, internship_placement_id: placementId.value, answers },
    { onSuccess: goBack }
  );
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

    <div v-if="isLoading || !questionnaire" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <template v-else>
      <div v-if="questionnaire.is_submitted" class="flex items-center gap-3 rounded-md border border-teal-internity bg-white p-4 text-sm text-navy-internity">
        <CheckCircle2 class="w-5 h-5 text-teal-internity" />
        <span>{{ t('studentServices.questionnaires.fill.alreadySubmitted') }}</span>
      </div>

      <QuestionAnswerForm
        :questions="questionnaire.questions"
        :submitted-answers="submittedAnswers"
        :is-pending="isPending"
        :submit-label="t('studentServices.questionnaires.fill.submit')"
        @submit="handleSubmit"
        @cancel="goBack"
      />
    </template>
  </div>
</template>
