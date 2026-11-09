<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Award } from '@lucide/vue';
import { DetailEmptyState, DetailLoading, DetailPage, DetailTopBar } from '@/components/ui/detail';
import CertificateDetailPanel from '@/components/ui/certificate/CertificateDetailPanel.vue';
import { useCertificateDetailQuery } from '@/hooks/School/Certificates/certificate.queries';

const { t } = useI18n();
const route = useRoute();

const certificateId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useCertificateDetailQuery(certificateId);
const certificate = computed(() => data.value?.data ?? null);
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('schoolPlacement.certificates.detail.title')"
      :subtitle="certificate?.student_name ?? undefined"
      back-url="/dashboard/school/certificates"
      :icon="Award"
    />

    <DetailLoading v-if="isLoading" />

    <CertificateDetailPanel v-else-if="certificate" :certificate="certificate" />

    <DetailEmptyState v-else :icon="Award" :title="t('studentServices.certificates.detail.notFound')" />
  </DetailPage>
</template>
