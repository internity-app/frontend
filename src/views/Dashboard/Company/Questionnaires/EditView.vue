<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import QuestionnaireForm from './_components/QuestionnaireForm.vue';
import { useQuestionnaireDetailQuery } from '@/hooks/Company/Questionnaires/questionnaire.queries';
import { useUpdateQuestionnaireMutation } from '@/hooks/Company/Questionnaires/questionnaire.mutations';
import { ClipboardList, Loader2 } from '@lucide/vue';
import type { QuestionnairePayload } from '@/types/Company/Questionnaires/questionnaire';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const questionnaireId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useQuestionnaireDetailQuery(questionnaireId);
const { mutate: updateQuestionnaire, isPending } = useUpdateQuestionnaireMutation();

const handleSubmit = (payload: QuestionnairePayload) => {
  updateQuestionnaire({ id: questionnaireId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'company.questionnaires' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyAssessment.questionnaires.edit.title')"
      :subtitle="t('companyAssessment.questionnaires.edit.subtitle')"
      backUrl="/dashboard/company/questionnaires"
      :icon="ClipboardList"
    />

    <div v-if="isLoading || !detailData?.data" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <QuestionnaireForm
      v-else
      :key="detailData.data.id"
      :initial="detailData.data"
      :is-pending="isPending"
      :submit-label="t('companyAssessment.questionnaires.edit.submit')"
      omit-unchanged-questions
      @submit="handleSubmit"
    />
  </div>
</template>
