<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import AssessmentTemplateForm from './_components/AssessmentTemplateForm.vue';
import { useCreateAssessmentTemplateMutation } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.mutations';
import { ClipboardList } from 'lucide-vue-next';
import type { AssessmentTemplatePayload } from '@/types/School/AssessmentTemplates/assessmentTemplate';

const { t } = useI18n();
const router = useRouter();
const { mutate: createTemplate, isPending } = useCreateAssessmentTemplateMutation();

const handleSubmit = (payload: AssessmentTemplatePayload) => {
  createTemplate(payload, {
    onSuccess: () => router.push({ name: 'school.assessment-templates' })
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('assessment.templates.create.title')"
      :subtitle="t('assessment.templates.create.subtitle')"
      backUrl="/dashboard/school/assessment-templates"
      :icon="ClipboardList"
    />

    <AssessmentTemplateForm :pending="isPending" @submit="handleSubmit" />
  </div>
</template>
