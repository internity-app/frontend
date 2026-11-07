<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Award, Building2, CalendarDays, Download, FileText, ShieldCheck, UserRound } from '@lucide/vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateLong } from '@/lib/date';
import { formatFileSize, resolveStorageUrl } from '@/lib/file';
import type { Certificate, CertificateSignature } from '@/types/School/Certificates/certificate';

const props = defineProps<{
  certificate: Certificate;
}>();

const { t, te } = useI18n();

const translateOrRaw = (key: string, raw: string): string => (te(key) ? t(key) : raw);

const isSchool = computed(() => props.certificate.type === 'School');
const placement = computed(() => props.certificate.internship_placement ?? null);
const student = computed(() => placement.value?.student ?? null);
const signatures = computed(() => props.certificate.digital_signatures ?? []);
const fileUrl = computed(() => resolveStorageUrl(props.certificate.file?.file_path));
const typeLabel = computed(() => translateOrRaw(`studentServices.certificates.type.${props.certificate.type}`, props.certificate.type));
const signatureStatusVariant = (status: CertificateSignature['status']) => {
  switch (status) {
    case 'signed': return 'success';
    case 'failed': return 'destructive';
    case 'pending':
    default: return 'warning';
  }
};
const statusLabel = computed(() => translateOrRaw(`studentServices.certificates.status.${props.certificate.status}`, props.certificate.status));
</script>

<template>
  <div class="space-y-6">
    <div class="space-y-6">
      <section class="space-y-5 rounded-md border bg-white p-6 text-sm shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="text-xs text-slate-500">{{ t('ui.certificate.number') }}</p>
            <p class="break-all font-mono text-base font-bold text-navy-internity">
              {{ certificate.certificate_number || t('ui.certificate.numberUnavailable') }}
            </p>
            <template v-if="certificate.verification_code">
              <p class="mt-2 text-xs text-slate-500">{{ t('ui.certificate.verificationCode') }}</p>
              <p class="break-all font-mono text-sm font-semibold text-slate-700">{{ certificate.verification_code }}</p>
              <p class="text-xs text-slate-500">{{ t('ui.certificate.verificationCodeHint') }}</p>
            </template>
          </div>
          <Badge :variant="certificate.status === 'Active' ? 'success' : certificate.status === 'Revoked' ? 'destructive' : 'warning'">
            {{ statusLabel }}
          </Badge>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="flex items-start gap-2">
            <UserRound class="mt-0.5 w-4 h-4 shrink-0 text-slate-400" />
            <div>
              <p class="text-xs text-slate-500">{{ t('ui.certificate.student') }}</p>
              <p class="font-semibold text-navy-internity">{{ certificate.student_name || student?.user?.full_name || '-' }}</p>
              <p class="text-xs text-slate-500">
                {{ student?.student_number || '-' }}
                <template v-if="student?.class"> · {{ student.class.name }}<template v-if="student.class.major"> · {{ student.class.major.name }}</template></template>
              </p>
            </div>
          </div>

          <div class="flex items-start gap-2">
            <Building2 class="mt-0.5 w-4 h-4 shrink-0 text-slate-400" />
            <div>
              <p class="text-xs text-slate-500">{{ t('ui.certificate.placement') }}</p>
              <p class="font-semibold text-slate-700">{{ placement?.company?.name || '-' }}</p>
              <p v-if="placement?.company_branch" class="text-xs text-slate-500">{{ placement.company_branch.name }}</p>
            </div>
          </div>

          <div class="flex items-start gap-2">
            <CalendarDays class="mt-0.5 w-4 h-4 shrink-0 text-slate-400" />
            <div>
              <p class="text-xs text-slate-500">{{ t('ui.certificate.issueDate') }}</p>
              <p class="font-semibold text-slate-700">{{ formatDateLong(certificate.issue_date) }}</p>
            </div>
          </div>

          <div class="flex items-start gap-2">
            <Award class="mt-0.5 w-4 h-4 shrink-0 text-slate-400" />
            <div>
              <p class="text-xs text-slate-500">{{ t('ui.certificate.type') }}</p>
              <p class="font-semibold text-slate-700">{{ typeLabel }}</p>
            </div>
          </div>
        </div>

        <div v-if="isSchool && certificate.final_score !== null" class="flex items-center gap-4 rounded-lg bg-slate-50 px-4 py-3">
          <div>
            <p class="text-xs text-slate-500">{{ t('ui.certificate.finalScore') }}</p>
            <p class="text-2xl font-bold text-navy-internity">{{ certificate.final_score.toFixed(1) }}</p>
          </div>
          <Badge v-if="certificate.predicate" variant="navy" class="ml-auto">{{ t('ui.certificate.predicate', { value: certificate.predicate }) }}</Badge>
        </div>
      </section>

      <section v-if="isSchool" class="space-y-4 rounded-md border bg-white p-6 text-sm shadow-sm">
        <h3 class="flex items-center gap-2 text-base font-bold text-navy-internity">
          <ShieldCheck class="w-5 h-5 text-teal-internity" /> {{ t('ui.certificate.signatures') }}
        </h3>

        <p v-if="signatures.length === 0" class="text-slate-500">{{ t('ui.certificate.noSignatures') }}</p>

        <ul v-else class="divide-y divide-slate-100">
          <li v-for="signature in signatures" :key="signature.id" class="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div class="min-w-0">
              <p class="font-semibold text-slate-700">{{ signature.signer_name || '-' }}</p>
              <p v-if="signature.signer_nip" class="text-xs text-slate-500">{{ t('ui.certificate.nip', { nip: signature.signer_nip }) }}</p>
            </div>
            <div class="flex flex-col items-end gap-1 text-xs text-slate-500">
              <Badge :variant="signatureStatusVariant(signature.status)">{{ t(`ui.certificate.signatureStatus.${signature.status}`) }}</Badge>
              <p>{{ formatDateLong(signature.signed_at) }}</p>
            </div>
          </li>
        </ul>
      </section>
    </div>

    <aside class="h-fit space-y-4 rounded-md border bg-white p-6 text-sm shadow-sm">
      <h3 class="flex items-center gap-2 text-base font-bold text-navy-internity">
        <FileText class="w-5 h-5 text-teal-internity" /> {{ t('ui.certificate.file') }}
      </h3>

      <template v-if="certificate.file?.file_path">
        <div class="min-w-0">
          <p class="break-all font-medium text-slate-700">{{ certificate.file.file_name || t('ui.certificate.fileDefaultName') }}</p>
          <p v-if="certificate.file.file_size" class="text-xs text-slate-500">{{ formatFileSize(certificate.file.file_size) }}</p>
        </div>
        <Button as-child variant="outline" class="w-full">
          <a :href="fileUrl" target="_blank" rel="noopener noreferrer">
            <Download class="w-4 h-4" /> {{ t('ui.certificate.viewDownload') }}
          </a>
        </Button>
      </template>
      <p v-else class="text-slate-500">{{ t('ui.certificate.noFile') }}</p>
    </aside>
  </div>
</template>
