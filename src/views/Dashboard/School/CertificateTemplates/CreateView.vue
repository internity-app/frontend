<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import CertificateTemplateForm from './_components/CertificateTemplateForm.vue';
import { useCreateCertificateTemplateMutation } from '@/hooks/School/CertificateTemplates/certificateTemplate.mutations';
import { Award } from 'lucide-vue-next';
import type { CertificateTemplatePayload } from '@/types/School/CertificateTemplates/certificateTemplate';

const { t } = useI18n();
const router = useRouter();
const { mutate: createTemplate, isPending } = useCreateCertificateTemplateMutation();

const onSubmit = (payload: CertificateTemplatePayload) => {
  createTemplate(payload, {
    onSuccess: () => router.push({ name: 'school.certificate-templates' })
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolCertificateTemplates.form.createTitle')"
      :subtitle="t('schoolCertificateTemplates.form.createSubtitle')"
      backUrl="/dashboard/school/certificate-templates"
      :icon="Award"
    />
    <CertificateTemplateForm :is-pending="isPending" @submit="onSubmit" />
  </div>
</template>
