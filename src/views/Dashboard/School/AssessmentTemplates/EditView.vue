<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import AssessmentTemplateForm from './_components/AssessmentTemplateForm.vue';
import { useAssessmentTemplateDetailQuery } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.queries';
import { useUpdateAssessmentTemplateMutation } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.mutations';
import { ClipboardList, Loader2 } from '@lucide/vue';
import type { AssessmentTemplatePayload } from '@/types/School/AssessmentTemplates/assessmentTemplate';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const templateId = computed(() => Number(route.params.id));

const { data, isLoading } = useAssessmentTemplateDetailQuery(templateId);
const template = computed(() => data.value?.data ?? null);
const { mutate: updateTemplate, isPending } = useUpdateAssessmentTemplateMutation();

const handleSubmit = (payload: AssessmentTemplatePayload) => {
  updateTemplate({ id: templateId.value, payload }, {
    onSuccess: () => router.push({ name: 'school.assessment-templates' })
  });
};

const handleToggleActive = (isActive: boolean) => {
  updateTemplate({ id: templateId.value, payload: { is_active: isActive } });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('assessment.templates.edit.title')"
      :subtitle="t('assessment.templates.edit.subtitle')"
      backUrl="/dashboard/school/assessment-templates"
      :icon="ClipboardList"
    />

    <div v-if="isLoading" class="flex items-center justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <AssessmentTemplateForm v-else-if="template" :template="template" :pending="isPending" @submit="handleSubmit" @toggle-active="handleToggleActive" />
  </div>
</template>
