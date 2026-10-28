<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import DocumentTemplateForm from './_components/DocumentTemplateForm.vue';
import { useDocumentTemplateDetailQuery } from '@/hooks/School/DocumentTemplates/documentTemplate.queries';
import { useUpdateDocumentTemplateMutation } from '@/hooks/School/DocumentTemplates/documentTemplate.mutations';
import { FileText, Loader2 } from 'lucide-vue-next';
import type { DocumentTemplatePayload } from '@/types/School/DocumentTemplates/documentTemplate';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const templateId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useDocumentTemplateDetailQuery(templateId);
const { mutate: updateTemplate, isPending } = useUpdateDocumentTemplateMutation();

const onSubmit = (payload: DocumentTemplatePayload) => {
  updateTemplate({ id: templateId.value, payload }, {
    onSuccess: () => router.push({ name: 'school.document-templates' })
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolDocuments.templates.form.editTitle')"
      :subtitle="t('schoolDocuments.templates.form.editSubtitle')"
      backUrl="/dashboard/school/document-templates"
      :icon="FileText"
    />

    <div v-if="isLoading || !detailData?.data" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <DocumentTemplateForm v-else :template="detailData.data" :is-pending="isPending" @submit="onSubmit" />
  </div>
</template>
