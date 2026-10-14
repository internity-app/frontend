<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Award, Loader2 } from 'lucide-vue-next';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import CertificateDetailPanel from '@/components/ui/certificate/CertificateDetailPanel.vue';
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
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('studentServices.certificates.detail.title')"
      :subtitle="certificate ? typeLabel : t('studentServices.certificates.detail.loading')"
      back-url="/dashboard/student/certificates"
      :icon="Award"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <CertificateDetailPanel v-else-if="certificate" :certificate="certificate" />

    <div v-else class="rounded-md border bg-white p-12 text-center text-sm text-slate-500 shadow-sm">
      {{ t('studentServices.certificates.detail.notFound') }}
    </div>
  </div>
</template>
