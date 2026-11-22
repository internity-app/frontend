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
import { useCertificateDetailQuery } from '@/hooks/School/Certificates/certificate.queries';
import { useRevokeCertificateMutation } from '@/hooks/School/Certificates/certificate.mutations';

const { t } = useI18n();
const route = useRoute();
const authStore = useAuthStore();

const canRevoke = computed(() => authStore.hasPermission('certificates:delete'));
const certificateId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useCertificateDetailQuery(certificateId);
const certificate = computed(() => data.value?.data ?? null);

const revokeOpen = ref(false);
const { mutate: revokeCertificate, isPending: isRevoking } = useRevokeCertificateMutation();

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
      :title="t('schoolPlacement.certificates.detail.title')"
      :subtitle="certificate?.student_name ?? undefined"
      back-url="/dashboard/school/certificates"
      :icon="Award"
    >
      <template v-if="canRevoke && certificate?.status === 'Active'" #actions>
        <Button variant="destructive" :disabled="isRevoking" @click="revokeOpen = true">
          <Ban class="w-4 h-4" />
          {{ t('schoolPlacement.certificates.index.actionRevoke') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" />

    <CertificateDetailPanel v-else-if="certificate" :certificate="certificate" />

    <DetailEmptyState v-else :icon="Award" :title="t('studentServices.certificates.detail.notFound')" />

    <RevokeCertificateDialog
      v-model:open="revokeOpen"
      :certificate="certificate"
      :is-pending="isRevoking"
      @confirm="handleRevokeConfirm"
    />
  </DetailPage>
</template>
