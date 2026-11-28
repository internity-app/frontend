<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue';
import { Badge } from '@/components/ui/badge';
import { formatDateLong } from '@/lib/date';
import { usePublicCertificateQuery } from '@/hooks/Public/CertificateVerification/certificateVerification.queries';
import { Loader2, ShieldAlert, ShieldCheck } from '@lucide/vue';

const route = useRoute();
const { t, te } = useI18n();
const verificationCode = computed(() => String(route.params.verificationCode ?? ''));

const { data, isLoading } = usePublicCertificateQuery(verificationCode);
const certificate = computed(() => data.value?.data ?? null);

const statusLabel = (status: string) => (te(`publicVerification.status.${status}`) ? t(`publicVerification.status.${status}`) : status);
</script>

<template>
  <div class="min-h-screen bg-white">
    <header class="bg-navy-internity py-6">
      <div class="container mx-auto flex items-center justify-between gap-3 px-4">
        <h1 class="text-2xl font-bold text-white">{{ t('publicVerification.title') }}</h1>
        <LocaleSwitcher />
      </div>
    </header>

    <main class="container mx-auto max-w-3xl px-4 py-12">
      <div v-if="isLoading" class="flex justify-center p-12">
        <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
      </div>

      <div v-else-if="certificate" class="space-y-6">
        <div
          class="flex items-center gap-4 rounded-md border p-4"
          :class="certificate.is_valid ? 'border-teal-600 bg-teal-50' : 'border-red-300 bg-red-50'"
        >
          <ShieldCheck v-if="certificate.is_valid" class="w-10 h-10 text-teal-internity" />
          <ShieldAlert v-else class="w-10 h-10 text-red-600" />
          <div>
            <p class="text-lg font-bold" :class="certificate.is_valid ? 'text-teal-700' : 'text-red-700'">
              {{ certificate.is_valid ? t('publicVerification.valid') : t('publicVerification.invalid') }}
            </p>
            <p class="font-mono text-sm text-slate-600">{{ certificate.certificate_number }}</p>
          </div>
          <Badge class="ml-auto" :variant="certificate.is_valid ? 'success' : 'destructive'">{{ statusLabel(certificate.status) }}</Badge>
        </div>

        <dl class="grid grid-cols-1 gap-4 rounded-md border p-6 text-sm md:grid-cols-2">
          <div>
            <dt class="text-xs text-slate-500">{{ t('publicVerification.student') }}</dt>
            <dd class="font-semibold text-navy-internity">{{ certificate.student.full_name || '-' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500">{{ t('publicVerification.nisn') }}</dt>
            <dd class="text-slate-700">{{ certificate.student.nisn || '-' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500">{{ t('publicVerification.classMajor') }}</dt>
            <dd class="text-slate-700">{{ [certificate.student.class, certificate.student.major].filter(Boolean).join(' - ') || '-' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500">{{ t('publicVerification.school') }}</dt>
            <dd class="text-slate-700">{{ certificate.school.name || '-' }}<template v-if="certificate.school.npsn"> ({{ certificate.school.npsn }})</template></dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500">{{ t('publicVerification.company') }}</dt>
            <dd class="text-slate-700">{{ certificate.company.name || '-' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500">{{ t('publicVerification.issueDate') }}</dt>
            <dd class="text-slate-700">{{ formatDateLong(certificate.issue_date) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500">{{ t('publicVerification.score') }}</dt>
            <dd class="text-slate-700">{{ certificate.final_score !== null ? certificate.final_score.toFixed(1) : '-' }}<template v-if="certificate.predicate"> ({{ certificate.predicate }})</template></dd>
          </div>
        </dl>

        <section v-if="certificate.signatures.length > 0" class="space-y-3 rounded-md border p-6">
          <h2 class="text-base font-bold text-navy-internity">{{ t('publicVerification.signatures') }}</h2>
          <ul class="divide-y text-sm">
            <li v-for="(signature, index) in certificate.signatures" :key="index" class="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div>
                <p class="font-semibold text-slate-700">{{ signature.signer_name || '-' }}</p>
                <p v-if="signature.signer_nip" class="text-xs text-slate-500">{{ t('publicVerification.nip', { nip: signature.signer_nip }) }}</p>
                <p class="text-xs text-slate-500">{{ signature.provider }}</p>
              </div>
              <div class="text-right text-xs text-slate-500">
                <Badge variant="secondary">{{ t(`ui.certificate.signatureStatus.${signature.status}`) }}</Badge>
                <p class="mt-1">{{ formatDateLong(signature.signed_at) }}</p>
              </div>
            </li>
          </ul>
        </section>
      </div>

      <div v-else class="py-24 text-center text-slate-500">
        {{ t('publicVerification.notFound') }}
      </div>
    </main>
  </div>
</template>
