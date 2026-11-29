<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DetailField, DetailFieldGrid, DetailSection } from '@/components/ui/detail';
import { Input } from '@/components/ui/input';
import { formatDateLong } from '@/lib/date';
import { formatScore, getScoreVariant } from '@/lib/display';
import { usePublicCertificateQuery } from '@/hooks/Public/CertificateVerification/certificateVerification.queries';
import type { PublicCertificateSignature } from '@/types/Public/CertificateVerification/certificateVerification';
import internityLogoTransparent from '@/assets/InternityLogoTransparant.svg';
import { Award, Building2, Loader2, Medal, Search, ShieldAlert, ShieldCheck, UserRound } from '@lucide/vue';

const route = useRoute();
const router = useRouter();
const { t, te } = useI18n();

const verificationCode = computed(() => String(route.params.verificationCode ?? '').trim());
const lookupInput = ref(verificationCode.value);

watch(verificationCode, (nextCode) => {
  lookupInput.value = nextCode;
});

const { data, isLoading } = usePublicCertificateQuery(verificationCode);
const certificate = computed(() => data.value?.data ?? null);

const STATUS_VARIANTS: Record<string, BadgeVariants['variant']> = {
  Active: 'success',
  Draft: 'warning',
  Revoked: 'destructive',
};

const SIGNATURE_STATUS_VARIANTS: Record<PublicCertificateSignature['status'], BadgeVariants['variant']> = {
  signed: 'success',
  pending: 'warning',
  failed: 'destructive',
};

const statusLabel = (status: string) => (te(`publicVerification.status.${status}`) ? t(`publicVerification.status.${status}`) : status);
const typeLabel = (type: string) => (te(`publicVerification.type.${type}`) ? t(`publicVerification.type.${type}`) : type);

const hasScore = computed(() => Boolean(certificate.value && (certificate.value.final_score !== null || certificate.value.predicate)));

const submitLookup = () => {
  const cleaned = lookupInput.value.trim().replace(/\s+/g, '');
  if (!cleaned || cleaned === verificationCode.value) return;
  router.push({ name: 'certificate.verification', params: { verificationCode: cleaned } });
};
</script>

<template>
  <div class="flex min-h-screen flex-col bg-slate-50">
    <header class="sticky top-0 z-40 bg-navy-internity py-4 text-white shadow-sm">
      <div class="container mx-auto flex max-w-4xl items-center justify-between gap-4 px-4">
        <RouterLink :to="{ name: 'landing' }" class="inline-flex items-center gap-3">
          <span class="flex size-9 items-center justify-center rounded-xl bg-white p-1.5">
            <img :src="internityLogoTransparent" alt="Internity" class="size-full object-contain" />
          </span>
          <span class="text-lg font-bold tracking-tight text-white">Internity</span>
          <span class="hidden h-4 w-px bg-white/25 sm:block" aria-hidden="true" />
          <span class="hidden text-sm font-medium text-white/85 sm:inline">{{ t('publicVerification.title') }}</span>
        </RouterLink>
        <LocaleSwitcher />
      </div>
    </header>

    <main class="container mx-auto flex-1 max-w-4xl space-y-6 px-4 py-8 md:py-10">
      <div v-if="isLoading" class="flex justify-center rounded-2xl border border-slate-200 bg-white p-14">
        <Loader2 class="size-8 animate-spin text-teal-internity" />
      </div>

      <template v-else-if="certificate">
        <section
          class="rounded-2xl border p-6"
          :class="certificate.is_valid ? 'border-teal-200 bg-teal-50' : 'border-red-200 bg-red-50'"
        >
          <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div class="flex items-start gap-4">
              <div
                class="flex size-12 shrink-0 items-center justify-center rounded-xl"
                :class="certificate.is_valid ? 'bg-teal-internity text-white' : 'bg-red-600 text-white'"
              >
                <ShieldCheck v-if="certificate.is_valid" class="size-6" />
                <ShieldAlert v-else class="size-6" />
              </div>
              <div class="space-y-1">
                <h1
                  class="text-xl font-bold"
                  :class="certificate.is_valid ? 'text-navy-internity' : 'text-red-900'"
                >
                  {{ certificate.is_valid ? t('publicVerification.valid') : t('publicVerification.invalid') }}
                </h1>
                <p
                  class="text-sm"
                  :class="certificate.is_valid ? 'text-teal-900' : 'text-red-800'"
                >
                  {{ certificate.is_valid ? t('publicVerification.validDescription') : t('publicVerification.invalidDescription') }}
                </p>
                <p
                  class="pt-1 font-mono text-sm font-semibold"
                  :class="certificate.is_valid ? 'text-navy-internity' : 'text-red-900'"
                >
                  {{ certificate.certificate_number || '-' }}
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 sm:justify-end">
              <Badge :variant="STATUS_VARIANTS[certificate.status] ?? 'outline'">
                {{ statusLabel(certificate.status) }}
              </Badge>
              <Badge variant="navyOutline">
                {{ typeLabel(certificate.type) }}
              </Badge>
            </div>
          </div>
        </section>

        <DetailSection
          :title="t('publicVerification.sections.student')"
          :description="t('publicVerification.sections.studentDescription')"
          :icon="UserRound"
        >
          <DetailFieldGrid>
            <DetailField :label="t('publicVerification.student')" :value="certificate.student.full_name" />
            <DetailField :label="t('publicVerification.nisn')" :value="certificate.student.nisn" />
            <DetailField :label="t('publicVerification.class')" :value="certificate.student.class" />
            <DetailField :label="t('publicVerification.major')" :value="certificate.student.major" />
          </DetailFieldGrid>
        </DetailSection>

        <DetailSection
          :title="t('publicVerification.sections.institution')"
          :description="t('publicVerification.sections.institutionDescription')"
          :icon="Building2"
        >
          <DetailFieldGrid>
            <DetailField :label="t('publicVerification.school')" :value="certificate.school.name" />
            <DetailField :label="t('publicVerification.npsn')" :value="certificate.school.npsn" />
            <DetailField :label="t('publicVerification.company')" :value="certificate.company.name" />
            <DetailField
              :label="t('publicVerification.issueDate')"
              :value="certificate.issue_date ? formatDateLong(certificate.issue_date) : null"
            />
            <DetailField :label="t('publicVerification.certificateType')" :value="typeLabel(certificate.type)" />
            <DetailField :label="t('publicVerification.certificateNumber')" :value="certificate.certificate_number" mono />
            <DetailField :label="t('publicVerification.verificationCode')" :value="verificationCode" mono full />
          </DetailFieldGrid>
        </DetailSection>

        <DetailSection
          v-if="hasScore"
          :title="t('publicVerification.sections.evaluation')"
          :description="t('publicVerification.sections.evaluationDescription')"
          :icon="Medal"
        >
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p class="text-xs font-medium text-slate-500">{{ t('publicVerification.score') }}</p>
              <p class="mt-0.5 text-3xl font-bold tabular-nums text-navy-internity">{{ formatScore(certificate.final_score) }}</p>
            </div>
            <Badge v-if="certificate.predicate" :variant="getScoreVariant(certificate.final_score)">
              {{ t('publicVerification.predicateValue', { predicate: certificate.predicate }) }}
            </Badge>
          </div>
        </DetailSection>

        <DetailSection
          v-if="certificate.signatures.length > 0"
          :title="t('publicVerification.signatures')"
          :description="t('publicVerification.sections.signaturesDescription')"
          :icon="Award"
        >
          <ul class="divide-y divide-slate-100 text-sm">
            <li
              v-for="(signature, index) in certificate.signatures"
              :key="index"
              class="flex flex-wrap items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
            >
              <div class="space-y-0.5">
                <p class="font-semibold text-navy-internity">{{ signature.signer_name || '-' }}</p>
                <p v-if="signature.signer_nip" class="text-xs text-slate-500">
                  {{ t('publicVerification.nip', { nip: signature.signer_nip }) }}
                </p>
                <p v-if="signature.provider" class="text-xs text-slate-500">{{ signature.provider }}</p>
              </div>
              <div class="flex flex-col items-end gap-1 text-right text-xs text-slate-500">
                <Badge :variant="SIGNATURE_STATUS_VARIANTS[signature.status] ?? 'outline'">
                  {{ t(`ui.certificate.signatureStatus.${signature.status}`) }}
                </Badge>
                <p>{{ signature.signed_at ? formatDateLong(signature.signed_at) : t('publicVerification.notSignedYet') }}</p>
              </div>
            </li>
          </ul>
        </DetailSection>
      </template>

      <section v-else class="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <div class="mx-auto flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <ShieldAlert class="size-6" />
        </div>
        <h1 class="mt-4 text-xl font-bold text-navy-internity">{{ t('publicVerification.notFoundTitle') }}</h1>
        <p class="mx-auto mt-2 max-w-xl text-sm text-slate-600">{{ t('publicVerification.notFound') }}</p>
      </section>

      <section class="rounded-2xl border border-slate-200 bg-white p-6">
        <div class="space-y-1">
          <h2 class="text-base font-bold text-navy-internity">{{ t('publicVerification.lookup.title') }}</h2>
          <p class="text-xs text-slate-500">{{ t('publicVerification.lookup.description') }}</p>
        </div>
        <search class="mt-4 block">
          <form class="flex flex-col gap-3 sm:flex-row" @submit.prevent="submitLookup">
            <Input
              v-model="lookupInput"
              name="verification_code"
              class="flex-1 font-mono"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              :placeholder="t('publicVerification.lookup.placeholder')"
            />
            <Button type="submit" variant="navy" :disabled="!lookupInput.trim()">
              <Search class="size-4" />
              {{ t('publicVerification.lookup.submit') }}
            </Button>
          </form>
        </search>
      </section>
    </main>
  </div>
</template>
