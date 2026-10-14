<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import AssessmentTemplateForm from './_components/AssessmentTemplateForm.vue';
import type { AssessmentTemplateFormPayload } from '@/types/Company/AssessmentTemplates/assessmentTemplate';
import { useCreateCompanyAssessmentTemplateMutation } from '@/hooks/Company/AssessmentTemplates/assessmentTemplate.mutations';
import { ClipboardList } from 'lucide-vue-next';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();
const { mutate: createTemplate, isPending } = useCreateCompanyAssessmentTemplateMutation();

const handleSubmit = (payload: AssessmentTemplateFormPayload) => {
  const companyId = payload.company_id ?? authStore.companyId;
  if (!companyId) return;

  createTemplate({ ...payload, company_id: companyId }, {
    onSuccess: () => {
      router.push({ name: 'company.assessment-templates' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyAssessment.assessmentTemplates.create.title')"
      :subtitle="t('companyAssessment.assessmentTemplates.create.subtitle')"
      backUrl="/dashboard/company/assessment-templates"
      :icon="ClipboardList"
    />

    <AssessmentTemplateForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
