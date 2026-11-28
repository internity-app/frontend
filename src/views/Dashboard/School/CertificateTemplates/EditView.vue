<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import CertificateTemplateForm from './_components/CertificateTemplateForm.vue';
import { useCertificateTemplateDetailQuery } from '@/hooks/School/CertificateTemplates/certificateTemplate.queries';
import { useUpdateCertificateTemplateMutation } from '@/hooks/School/CertificateTemplates/certificateTemplate.mutations';
import { Award, Loader2 } from '@lucide/vue';
import type { CertificateTemplatePayload } from '@/types/School/CertificateTemplates/certificateTemplate';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const templateId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useCertificateTemplateDetailQuery(templateId);
const { mutate: updateTemplate, isPending } = useUpdateCertificateTemplateMutation();

const onSubmit = (payload: CertificateTemplatePayload) => {
  updateTemplate({ id: templateId.value, payload }, {
    onSuccess: () => router.push({ name: 'school.certificate-templates' })
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolCertificateTemplates.form.editTitle')"
      :subtitle="t('schoolCertificateTemplates.form.editSubtitle')"
      backUrl="/dashboard/school/certificate-templates"
      :icon="Award"
    />

    <div v-if="isLoading || !detailData?.data" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <CertificateTemplateForm v-else :template="detailData.data" :is-pending="isPending" @submit="onSubmit" />
  </div>
</template>
