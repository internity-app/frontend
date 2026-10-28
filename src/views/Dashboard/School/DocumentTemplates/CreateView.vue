<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import DocumentTemplateForm from './_components/DocumentTemplateForm.vue';
import { useCreateDocumentTemplateMutation } from '@/hooks/School/DocumentTemplates/documentTemplate.mutations';
import { FileText } from 'lucide-vue-next';
import type { DocumentTemplatePayload } from '@/types/School/DocumentTemplates/documentTemplate';

const { t } = useI18n();
const router = useRouter();
const { mutate: createTemplate, isPending } = useCreateDocumentTemplateMutation();

const onSubmit = (payload: DocumentTemplatePayload) => {
  createTemplate(payload, {
    onSuccess: () => router.push({ name: 'school.document-templates' })
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolDocuments.templates.form.createTitle')"
      :subtitle="t('schoolDocuments.templates.form.createSubtitle')"
      backUrl="/dashboard/school/document-templates"
      :icon="FileText"
    />
    <DocumentTemplateForm :is-pending="isPending" @submit="onSubmit" />
  </div>
</template>
