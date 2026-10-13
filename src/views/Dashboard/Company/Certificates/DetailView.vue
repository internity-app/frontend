<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { Award, Loader2 } from 'lucide-vue-next';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import CertificateDetailPanel from '@/components/ui/certificate/CertificateDetailPanel.vue';
import { useCompanyCertificateDetailQuery } from '@/hooks/Company/Certificates/certificate.queries';

const route = useRoute();

const certificateId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useCompanyCertificateDetailQuery(certificateId);
const certificate = computed(() => data.value?.data ?? null);
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Detail Sertifikat Industri"
      :subtitle="certificate?.student_name ?? 'Memuat data sertifikat...'"
      back-url="/dashboard/company/certificates"
      :icon="Award"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <CertificateDetailPanel v-else-if="certificate" :certificate="certificate" />

    <div v-else class="rounded-md border bg-white p-12 text-center text-sm text-slate-500 shadow-sm">
      Sertifikat tidak ditemukan.
    </div>
  </div>
</template>
