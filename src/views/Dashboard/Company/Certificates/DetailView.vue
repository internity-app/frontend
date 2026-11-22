<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Award, Ban } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { DetailEmptyState, DetailLoading, DetailPage, DetailTopBar } from '@/components/ui/detail';
import CertificateDetailPanel from '@/components/shared/certificate/CertificateDetailPanel.vue';
import RevokeCertificateDialog from '@/components/shared/certificate/RevokeCertificateDialog.vue';
import { useAuthStore } from '@/lib/stores/auth';
import { useCompanyCertificateDetailQuery } from '@/hooks/Company/Certificates/certificate.queries';
import { useRevokeCompanyCertificateMutation } from '@/hooks/Company/Certificates/certificate.mutations';

const route = useRoute();
const { t } = useI18n();
const authStore = useAuthStore();

const canRevoke = computed(() => authStore.isCompanyUser && authStore.hasPermission('industry-certificates:delete'));
const certificateId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useCompanyCertificateDetailQuery(certificateId);
const certificate = computed(() => data.value?.data ?? null);

const revokeOpen = ref(false);
const { mutate: revokeCertificate, isPending: isRevoking } = useRevokeCompanyCertificateMutation();

const handleRevokeConfirm = (reason: string) => {
  if (!certificate.value) return;
  revokeCertificate(
    { id: certificate.value.id, payload: { reason } },
    { onSuccess: () => { revokeOpen.value = false; } },
  );
};
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('companyAdmin.certificates.detail.title')"
      :subtitle="certificate?.student_name ?? undefined"
      back-url="/dashboard/company/certificates"
      :icon="Award"
    >
      <template v-if="canRevoke && certificate?.status === 'Active'" #actions>
        <Button variant="destructive" :disabled="isRevoking" @click="revokeOpen = true">
          <Ban class="w-4 h-4" />
          {{ t('companyAdmin.certificates.index.actions.revoke') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" />

    <CertificateDetailPanel v-else-if="certificate" :certificate="certificate" />

    <DetailEmptyState v-else :icon="Award" :title="t('companyAdmin.certificates.detail.notFound')" />

    <RevokeCertificateDialog
      v-model:open="revokeOpen"
      :certificate="certificate"
      :is-pending="isRevoking"
      @confirm="handleRevokeConfirm"
    />
  </DetailPage>
</template>
