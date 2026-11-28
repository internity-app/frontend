<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
import QuestionnaireForm from './_components/QuestionnaireForm.vue';
import { useQuestionnaireDetailQuery, useQuestionnaireReportQuery } from '@/hooks/Company/Questionnaires/questionnaire.queries';
import { useUpdateQuestionnaireMutation } from '@/hooks/Company/Questionnaires/questionnaire.mutations';
import { ClipboardList, Loader2 } from '@lucide/vue';
import type { QuestionnairePayload } from '@/types/Company/Questionnaires/questionnaire';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const questionnaireId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useQuestionnaireDetailQuery(questionnaireId);
const { data: reportData, isLoading: isLoadingReport } = useQuestionnaireReportQuery(questionnaireId);
const hasResponses = computed(() => (reportData.value?.data?.total_responses ?? 0) > 0);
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

    <div v-if="isLoading || isLoadingReport" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <QuestionnaireForm
      v-else-if="detailData?.data"
      :key="detailData.data.id"
      :initial="detailData.data"
      :is-pending="isPending"
      :submit-label="t('companyAssessment.questionnaires.edit.submit')"
      :lock-questions="hasResponses"
      omit-unchanged-questions
      @submit="handleSubmit"
    />

    <DetailEmptyState
      v-else
      :icon="ClipboardList"
      :title="t('companyAssessment.questionnaires.detail.loadError')"
    />
  </div>
</template>
