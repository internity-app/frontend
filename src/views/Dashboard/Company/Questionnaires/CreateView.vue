<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import QuestionnaireForm from './_components/QuestionnaireForm.vue';
import { useCreateQuestionnaireMutation } from '@/hooks/Company/Questionnaires/questionnaire.mutations';
import { ClipboardList } from 'lucide-vue-next';
import type { QuestionnairePayload } from '@/types/Company/Questionnaires/questionnaire';

const { t } = useI18n();
const router = useRouter();
const { mutate: createQuestionnaire, isPending } = useCreateQuestionnaireMutation();

const handleSubmit = (payload: QuestionnairePayload) => {
  createQuestionnaire(payload, {
    onSuccess: () => {
      router.push({ name: 'company.questionnaires' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyAssessment.questionnaires.create.title')"
      :subtitle="t('companyAssessment.questionnaires.create.subtitle')"
      backUrl="/dashboard/company/questionnaires"
      :icon="ClipboardList"
    />

    <QuestionnaireForm :is-pending="isPending" :submit-label="t('companyAssessment.questionnaires.create.submit')" @submit="handleSubmit" />
  </div>
</template>
