<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Award, Building2, CalendarDays, Download, FileText, KeyRound, Medal, ShieldCheck, UserRound } from '@lucide/vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DetailCallout,
  DetailField,
  DetailFieldGrid,
  DetailHero,
  DetailLayout,
  DetailMetaItem,
  DetailSection,
  DetailSteps,
} from '@/components/ui/detail';
import { formatDateLong, formatDateTime } from '@/lib/date';
import { formatFileSize, resolveStorageUrl } from '@/lib/file';
import { CERTIFICATE_STATUS_VARIANTS } from '@/types/School/Certificates/certificate';
import type { Certificate, CertificateSignature } from '@/types/School/Certificates/certificate';
import type { DetailStep, DetailStepStatus } from '@/types/Common/detail';

const props = defineProps<{
  certificate: Certificate;
}>();

const { t, te } = useI18n();

const translateOrRaw = (key: string, raw: string): string => (te(key) ? t(key) : raw);

const SIGNATURE_STEP_STATUS: Record<CertificateSignature['status'], DetailStepStatus> = {
  signed: 'done',
  failed: 'rejected',
  pending: 'current',
};

const isSchool = computed(() => props.certificate.type === 'School');
const placement = computed(() => props.certificate.internship_placement ?? null);
const student = computed(() => placement.value?.student ?? null);
const signatures = computed(() => props.certificate.digital_signatures ?? []);
const fileUrl = computed(() => resolveStorageUrl(props.certificate.file?.file_path));
const typeLabel = computed(() => translateOrRaw(`studentServices.certificates.type.${props.certificate.type}`, props.certificate.type));
const statusLabel = computed(() => {
  const namespace = isSchool.value ? 'studentServices.certificates.status' : 'companyAdmin.certificates.status';
  return translateOrRaw(`${namespace}.${props.certificate.status}`, props.certificate.status);
});
const studentName = computed(() => props.certificate.student_name || student.value?.user?.full_name || null);
const placementText = computed(() => [placement.value?.company?.name, placement.value?.company_branch?.name].filter(Boolean).join(' - '));
const hasScore = computed(() => isSchool.value && props.certificate.final_score !== null);

const signatureSteps = computed<DetailStep[]>(() =>
  signatures.value.map((signature) => ({
    key: signature.id,
    title: signature.signer_name || '-',
    description: signature.signer_nip ? t('ui.certificate.nip', { nip: signature.signer_nip }) : null,
    meta: [t(`ui.certificate.signatureStatus.${signature.status}`), signature.signed_at ? formatDateLong(signature.signed_at) : null].filter(Boolean).join(' · '),
    status: SIGNATURE_STEP_STATUS[signature.status] ?? 'pending',
  })),
);
</script>

<template>
  <div class="space-y-6">
    <DetailHero
      :title="certificate.certificate_number || t('ui.certificate.numberUnavailable')"
      :eyebrow="t('ui.certificate.number')"
      :icon="Award"
    >
      <template #badges>
        <Badge :variant="CERTIFICATE_STATUS_VARIANTS[certificate.status]">{{ statusLabel }}</Badge>
        <Badge variant="neutralSoft">{{ typeLabel }}</Badge>
      </template>
      <template #meta>
        <DetailMetaItem :label="t('ui.certificate.student')" :value="studentName" :icon="UserRound" />
        <DetailMetaItem :label="t('ui.certificate.placement')" :value="placement?.company?.name" :icon="Building2" />
        <DetailMetaItem :label="t('ui.certificate.issueDate')" :value="certificate.issue_date ? formatDateLong(certificate.issue_date) : null" :icon="CalendarDays" />
        <DetailMetaItem :label="t('ui.certificate.type')" :value="typeLabel" :icon="Award" />
      </template>
    </DetailHero>

    <DetailLayout>
      <DetailCallout
        v-if="certificate.status === 'Revoked'"
        variant="danger"
        :title="t('ui.certificate.revokedCalloutTitle')"
      >
        <div class="space-y-1 text-sm">
          <p v-if="certificate.revoked_reason">
            <span class="font-semibold">{{ t('ui.certificate.revokedReason') }}:</span> {{ certificate.revoked_reason }}
          </p>
          <p v-if="certificate.revoked_by_name">
            <span class="font-semibold">{{ t('ui.certificate.revokedBy') }}:</span> {{ certificate.revoked_by_name }}
          </p>
          <p v-if="certificate.revoked_at">
            <span class="font-semibold">{{ t('ui.certificate.revokedAt') }}:</span> {{ formatDateTime(certificate.revoked_at) }}
          </p>
          <p v-if="certificate.superseded_by_certificate_id">
            <span class="font-semibold">{{ t('ui.certificate.supersededBy') }}:</span> #{{ certificate.superseded_by_certificate_id }}
          </p>
        </div>
      </DetailCallout>

      <DetailSection
        :title="t('ui.certificate.sections.detail')"
        :description="t('ui.certificate.sections.detailDescription')"
        :icon="Award"
      >
        <DetailFieldGrid>
          <DetailField :label="t('ui.certificate.student')" :value="studentName" />
          <DetailField :label="t('ui.certificate.studentNumber')" :value="student?.student_number" />
          <DetailField :label="t('ui.studentIdentity.class')" :value="student?.class?.name" />
          <DetailField :label="t('ui.studentIdentity.major')" :value="student?.class?.major?.name" />
          <DetailField :label="t('ui.certificate.placement')" :value="placementText" />
          <DetailField :label="t('ui.certificate.issueDate')" :value="certificate.issue_date ? formatDateLong(certificate.issue_date) : null" />
          <DetailField :label="t('ui.certificate.type')" :value="typeLabel" />
        </DetailFieldGrid>
      </DetailSection>

      <DetailSection v-if="hasScore" :title="t('ui.certificate.finalScore')" :icon="Medal">
        <div class="flex items-center gap-4">
          <p class="text-3xl font-bold text-navy-internity">{{ certificate.final_score?.toFixed(1) }}</p>
          <Badge v-if="certificate.predicate" variant="navy" class="ml-auto">{{ t('ui.certificate.predicate', { value: certificate.predicate }) }}</Badge>
        </div>
      </DetailSection>

      <DetailSection
        v-if="isSchool"
        :title="t('ui.certificate.signatures')"
        :description="t('ui.certificate.sections.signaturesDescription')"
        :icon="ShieldCheck"
      >
        <p v-if="signatures.length === 0" class="text-sm text-slate-500">{{ t('ui.certificate.noSignatures') }}</p>
        <DetailSteps v-else :items="signatureSteps" />
      </DetailSection>

      <template #aside>
        <DetailSection
          :title="t('ui.certificate.file')"
          :description="t('ui.certificate.sections.fileDescription')"
          :icon="FileText"
        >
          <div v-if="certificate.file?.file_path" class="space-y-4">
            <div class="min-w-0">
              <p class="break-all text-sm font-semibold text-navy-internity">{{ certificate.file.file_name || t('ui.certificate.fileDefaultName') }}</p>
              <p v-if="certificate.file.file_size" class="text-xs text-slate-500">{{ formatFileSize(certificate.file.file_size) }}</p>
            </div>
            <Button as-child variant="gradientTeal" class="w-full">
              <a :href="fileUrl" target="_blank" rel="noopener noreferrer">
                <Download class="w-4 h-4" /> {{ t('ui.certificate.viewDownload') }}
              </a>
            </Button>
          </div>
          <p v-else class="text-sm text-slate-500">{{ t('ui.certificate.noFile') }}</p>
        </DetailSection>

        <DetailSection v-if="certificate.verification_code" :title="t('ui.certificate.verificationCode')" :icon="KeyRound">
          <div class="space-y-4">
            <p class="break-all font-mono text-base font-bold text-navy-internity">{{ certificate.verification_code }}</p>
            <DetailCallout variant="info">{{ t('ui.certificate.verificationCodeHint') }}</DetailCallout>
          </div>
        </DetailSection>
      </template>
    </DetailLayout>
  </div>
</template>
