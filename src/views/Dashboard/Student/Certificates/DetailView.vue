<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Award } from '@lucide/vue';
import { DetailEmptyState, DetailLoading, DetailPage, DetailTopBar } from '@/components/ui/detail';
import CertificateDetailPanel from '@/components/shared/certificate/CertificateDetailPanel.vue';
import { useStudentCertificateDetailQuery } from '@/hooks/Student/Certificates/certificate.queries';

const { t, te } = useI18n();
const route = useRoute();

const certificateId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useStudentCertificateDetailQuery(certificateId);
const certificate = computed(() => data.value?.data ?? null);
const typeLabel = computed(() => {
  if (!certificate.value) return '';
  const key = `studentServices.certificates.type.${certificate.value.type}`;
  return te(key) ? t(key) : certificate.value.type;
});
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('studentServices.certificates.detail.title')"
      :subtitle="certificate ? typeLabel : undefined"
      back-url="/dashboard/student/certificates"
      :icon="Award"
    />

    <DetailLoading v-if="isLoading" />

    <CertificateDetailPanel v-else-if="certificate" :certificate="certificate" />

    <DetailEmptyState v-else :icon="Award" :title="t('studentServices.certificates.detail.notFound')" />
  </DetailPage>
</template>
