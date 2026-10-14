<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import AssessmentTemplateForm from './_components/AssessmentTemplateForm.vue';
import type { AssessmentTemplateFormPayload } from '@/types/Company/AssessmentTemplates/assessmentTemplate';
import { useCompanyAssessmentTemplateDetailQuery } from '@/hooks/Company/AssessmentTemplates/assessmentTemplate.queries';
import { useUpdateCompanyAssessmentTemplateMutation } from '@/hooks/Company/AssessmentTemplates/assessmentTemplate.mutations';
import { ClipboardList, Loader2 } from 'lucide-vue-next';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const templateId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useCompanyAssessmentTemplateDetailQuery(templateId);
const { mutate: updateTemplate, isPending } = useUpdateCompanyAssessmentTemplateMutation();

const handleSubmit = (payload: AssessmentTemplateFormPayload) => {
  updateTemplate({ id: templateId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'company.assessment-templates' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyAssessment.assessmentTemplates.edit.title')"
      :subtitle="t('companyAssessment.assessmentTemplates.edit.subtitle')"
      backUrl="/dashboard/company/assessment-templates"
      :icon="ClipboardList"
    />

    <div v-if="isLoading || !detailData?.data" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <AssessmentTemplateForm
      v-else
      :key="detailData.data.id"
      :template="detailData.data"
      :is-pending="isPending"
      @submit="handleSubmit"
    />
  </div>
</template>
