<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Award } from '@lucide/vue';
import { DetailEmptyState, DetailLoading, DetailPage, DetailTopBar } from '@/components/ui/detail';
import CertificateDetailPanel from '@/components/ui/certificate/CertificateDetailPanel.vue';
import { useCompanyCertificateDetailQuery } from '@/hooks/Company/Certificates/certificate.queries';

const route = useRoute();
const { t } = useI18n();

const certificateId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useCompanyCertificateDetailQuery(certificateId);
const certificate = computed(() => data.value?.data ?? null);
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('companyAdmin.certificates.detail.title')"
      :subtitle="certificate?.student_name ?? undefined"
      back-url="/dashboard/company/certificates"
      :icon="Award"
    />

    <DetailLoading v-if="isLoading" />

    <CertificateDetailPanel v-else-if="certificate" :certificate="certificate" />

    <DetailEmptyState v-else :icon="Award" :title="t('companyAdmin.certificates.detail.notFound')" />
  </DetailPage>
</template>
