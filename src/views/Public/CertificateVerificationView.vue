<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef, useTemplateRef, watch, type ComponentPublicInstance } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatDateLong } from '@/lib/date';
import { formatScore, getScoreVariant, translateOr } from '@/lib/display';
import { toast } from '@/lib/toast';
import { usePublicCertificateQuery } from '@/hooks/Public/CertificateVerification/certificateVerification.queries';
import type { PublicCertificateSignature } from '@/types/Public/CertificateVerification/certificateVerification';
import internityLogoTransparent from '@/assets/InternityLogoTransparant.svg';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  CircleX,
  Clock,
  Copy,
  Loader2,
  Search as SearchIcon,
  ShieldAlert,
  ShieldCheck,
} from '@lucide/vue';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const authTargetRoute = computed(() => ({ name: authStore.isAuthenticated ? 'dashboard' : 'login' }));
const { t } = useI18n();

const verificationCode = computed(() => String(route.params.verificationCode ?? '').trim());
const lookupInput = shallowRef('');
const lookupInputEl = useTemplateRef<ComponentPublicInstance>('lookupInputEl');
const copied = shallowRef(false);
let copyResetTimer: ReturnType<typeof setTimeout> | null = null;

const { data, isLoading, isFetching, refetch } = usePublicCertificateQuery(verificationCode);
const certificate = computed(() => data.value?.data ?? null);
const isValid = computed(() => Boolean(certificate.value?.is_valid));
const hasScore = computed(() => Boolean(certificate.value && (certificate.value.final_score !== null || certificate.value.predicate)));

const formattedVerificationCode = computed(() => {
  const normalized = verificationCode.value.replace(/[\s-]+/g, '').toUpperCase();
  return normalized.match(/.{1,4}/g)?.join('-') ?? verificationCode.value;
});

const heroTitle = computed(() => {
  if (isLoading.value) return t('publicVerification.title');
  if (!certificate.value) return t('publicVerification.notFoundTitle');
  return certificate.value.is_valid ? t('publicVerification.valid') : t('publicVerification.invalid');
});

const heroDescription = computed(() => {
  if (isLoading.value) return t('publicVerification.loading');
  if (!certificate.value) return t('publicVerification.notFound');
  return certificate.value.is_valid
    ? t('publicVerification.validDescription')
    : t('publicVerification.invalidDescription');
});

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

const statusLabel = (status: string) => translateOr(`publicVerification.status.${status}`, status);
const typeLabel = (type: string) => translateOr(`publicVerification.type.${type}`, type);

watch(verificationCode, () => {
  lookupInput.value = '';
  copied.value = false;
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

onBeforeUnmount(() => {
  if (copyResetTimer) {
    clearTimeout(copyResetTimer);
  }
});

const copyVerificationCode = async () => {
  if (!verificationCode.value) return;
  try {
    await navigator.clipboard.writeText(verificationCode.value);
    copied.value = true;
    toast.success(t('publicVerification.codeCopied'));
    if (copyResetTimer) {
      clearTimeout(copyResetTimer);
    }
    copyResetTimer = setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    copied.value = false;
  }
};


const submitLookup = () => {
  const cleaned = lookupInput.value.trim().replace(/[\s-]+/g, '').toUpperCase();
  if (!cleaned) {
    toast.error(t('publicVerification.lookup.emptyError'));
    const inputEl = lookupInputEl.value?.$el;
    if (inputEl instanceof HTMLInputElement) {
      inputEl.focus();
    }
    return;
  }

  if (cleaned === verificationCode.value.replace(/[\s-]+/g, '').toUpperCase()) {
    lookupInput.value = '';
    void refetch();
    return;
  }

  void router.push({ name: 'certificate.verification', params: { verificationCode: cleaned } });
};
</script>

<template>
  <div class="flex min-h-screen flex-col bg-white text-navy-internity selection:bg-teal-soft-internity selection:text-navy-internity">
    <div class="sticky top-4 z-40 mx-auto -mb-20 w-full max-w-6xl px-4 pt-4 sm:px-6 lg:px-8 print:hidden">
      <header class="rounded-full border border-navy-internity bg-white px-4 py-2.5 text-navy-internity shadow-brutal-teal sm:px-6">
        <div class="flex items-center justify-between gap-4">
          <RouterLink
            :to="{ name: 'landing' }"
            class="flex shrink-0 items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-internity"
          >
            <img :src="internityLogoTransparent" :alt="t('landing.logoAlt')" class="size-7 object-contain" />
            <span class="text-xl font-extrabold tracking-tight text-navy-internity">{{ t('landing.brand') }}</span>
          </RouterLink>

          <div class="flex items-center gap-3">
            <LocaleSwitcher />
            <RouterLink
              :to="authTargetRoute"
              class="inline-flex cursor-pointer items-center justify-center rounded-full bg-navy-internity px-5 py-2 text-sm font-semibold text-white shadow-brutal-teal-sm transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-teal-deep-internity active:translate-x-1 active:translate-y-1 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-internity sm:text-base"
            >
              {{ authStore.isAuthenticated ? t('landing.nav.dashboard') : t('landing.nav.login') }}
            </RouterLink>
          </div>
        </div>
      </header>
    </div>

    <section class="relative overflow-hidden rounded-b-3xl bg-navy-internity pt-30 pb-22 text-white md:rounded-b-4xl md:pt-34 md:pb-26 print:rounded-none print:bg-white print:pt-4 print:pb-6 print:text-navy-internity">
      <div
        aria-hidden="true"
        :class="[
          'pointer-events-none absolute -top-24 -left-24 size-96 rounded-full blur-3xl print:hidden',
          !isLoading && (!certificate || !isValid) ? 'bg-red-500/20' : 'bg-teal-internity/25',
        ]"
      />
      <div
        aria-hidden="true"
        class="pointer-events-none absolute right-0 bottom-0 size-80 rounded-full bg-teal-deep-internity/35 blur-3xl print:hidden"
      />

      <div class="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div class="mb-6 print:hidden">
          <RouterLink
            :to="{ name: 'landing' }"
            class="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-teal-soft-internity transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-soft-internity"
          >
            <ArrowLeft class="size-4" aria-hidden="true" />
            <span>{{ t('publicVerification.backToHome') }}</span>
          </RouterLink>
        </div>

        <div class="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div
            aria-hidden="true"
            :class="[
              'flex size-14 shrink-0 items-center justify-center rounded-2xl border-2 sm:size-16 print:border-navy-internity',
              isLoading
                ? 'border-teal-soft-internity/40 bg-teal-deep-internity text-teal-soft-internity'
                : certificate && isValid
                  ? 'border-teal-soft-internity bg-teal-internity text-white shadow-brutal-white print:shadow-none'
                  : 'border-red-300 bg-red-600 text-white shadow-brutal-white print:shadow-none',
            ]"
          >
            <Loader2 v-if="isLoading" class="size-7 animate-spin" />
            <ShieldCheck v-else-if="certificate && isValid" class="size-8" />
            <ShieldAlert v-else class="size-8" />
          </div>

          <div class="min-w-0 flex-1 space-y-2.5">
            <h1 class="text-hero-mobile font-extrabold leading-tight tracking-tight text-balance text-white sm:text-6xl print:text-navy-internity">
              {{ heroTitle }}
            </h1>
            <p class="max-w-2xl text-base leading-relaxed text-teal-soft-internity/90 sm:text-lg print:text-slate-700">
              {{ heroDescription }}
            </p>

            <div v-if="!isLoading && certificate" class="flex flex-wrap items-center gap-2 pt-1">
              <Badge :variant="STATUS_VARIANTS[certificate.status] ?? 'secondary'" class="px-3 py-1 text-xs font-bold">
                {{ statusLabel(certificate.status) }}
              </Badge>
              <span class="inline-flex items-center rounded-full border border-teal-soft-internity/40 bg-white/10 px-3 py-1 text-xs font-bold text-white print:border-navy-internity print:bg-transparent print:text-navy-internity">
                {{ typeLabel(certificate.type) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <main class="relative z-10 mx-auto -mt-12 w-full max-w-4xl flex-1 space-y-8 px-4 pb-16 sm:px-6 md:-mt-14 lg:px-8 print:mt-0 print:pb-4">
      <section
        v-if="isLoading"
        role="status"
        :aria-label="t('publicVerification.loading')"
        class="overflow-hidden rounded-2xl border-2 border-navy-internity bg-white shadow-brutal-teal"
      >
        <div class="flex flex-wrap items-center justify-between gap-4 border-b-2 border-navy-internity bg-slate-50 px-6 py-4 sm:px-8">
          <div class="h-5 w-48 animate-pulse rounded-md bg-slate-200" />
          <div class="h-8 w-44 animate-pulse rounded-lg bg-slate-200" />
        </div>
        <div class="space-y-8 p-6 sm:p-8">
          <div class="space-y-4">
            <div class="h-9 w-64 animate-pulse rounded-lg bg-slate-200" />
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div class="h-12 animate-pulse rounded-lg bg-slate-100" />
              <div class="h-12 animate-pulse rounded-lg bg-slate-100" />
              <div class="h-12 animate-pulse rounded-lg bg-slate-100" />
            </div>
          </div>
          <div class="grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2">
            <div class="h-14 animate-pulse rounded-lg bg-slate-100" />
            <div class="h-14 animate-pulse rounded-lg bg-slate-100" />
            <div class="h-14 animate-pulse rounded-lg bg-slate-100" />
            <div class="h-14 animate-pulse rounded-lg bg-slate-100" />
          </div>
        </div>
      </section>

      <article
        v-else-if="certificate"
        class="overflow-hidden rounded-2xl border-2 border-navy-internity bg-white shadow-brutal-teal print:border print:shadow-none"
      >
        <div
          :class="[
            'flex flex-col gap-3 border-b-2 border-navy-internity px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8',
            isValid ? 'bg-teal-soft-internity/30' : 'bg-red-50',
          ]"
        >
          <div class="min-w-0">
            <p class="text-xs font-semibold text-slate-700">{{ t('publicVerification.certificateNumber') }}</p>
            <p class="mt-0.5 truncate font-mono text-base font-extrabold tracking-tight text-navy-internity sm:text-lg">
              {{ certificate.certificate_number || '-' }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              :aria-label="`${t('publicVerification.copyCode')}: ${formattedVerificationCode}`"
              class="h-auto rounded-lg border-navy-internity/30 bg-white px-3 py-2 font-mono text-xs font-bold text-navy-internity shadow-none hover:border-teal-internity hover:bg-teal-soft-internity/30 hover:text-navy-internity sm:text-sm"
              @click="copyVerificationCode"
            >
              <span>{{ formattedVerificationCode }}</span>
              <Check v-if="copied" class="size-4 text-teal-internity" aria-hidden="true" />
              <Copy v-else class="size-4 text-slate-600 print:hidden" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div
          :class="[
            'grid grid-cols-1 border-b border-slate-200',
            hasScore ? 'lg:grid-cols-12' : '',
          ]"
        >
          <div :class="['p-6 sm:p-8', hasScore ? 'lg:col-span-8' : '']">
            <h2 class="text-2xl font-extrabold tracking-tight text-navy-internity sm:text-4xl">
              {{ certificate.student.full_name || '-' }}
            </h2>

            <dl class="mt-6 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
              <div>
                <dt class="text-xs font-semibold text-slate-600">{{ t('publicVerification.nisn') }}</dt>
                <dd class="mt-1 font-mono text-sm font-bold tabular-nums text-navy-internity sm:text-base">
                  {{ certificate.student.nisn || '-' }}
                </dd>
              </div>
              <div>
                <dt class="text-xs font-semibold text-slate-600">{{ t('publicVerification.class') }}</dt>
                <dd class="mt-1 text-sm font-bold text-navy-internity sm:text-base">
                  {{ certificate.student.class || '-' }}
                </dd>
              </div>
              <div>
                <dt class="text-xs font-semibold text-slate-600">{{ t('publicVerification.major') }}</dt>
                <dd class="mt-1 text-sm font-bold text-navy-internity sm:text-base">
                  {{ certificate.student.major || '-' }}
                </dd>
              </div>
            </dl>
          </div>

          <div
            v-if="hasScore"
            class="flex flex-col justify-between gap-4 border-t border-slate-200 bg-slate-50/90 p-6 sm:p-8 lg:col-span-4 lg:border-t-0 lg:border-l"
          >
            <div>
              <h2 class="text-sm font-bold text-slate-700">{{ t('publicVerification.sections.evaluation') }}</h2>
              <p class="mt-2 text-5xl font-extrabold leading-none tracking-tight tabular-nums text-navy-internity">
                {{ formatScore(certificate.final_score) }}
              </p>
              <p class="mt-1 text-xs font-medium text-slate-600">{{ t('publicVerification.score') }}</p>
            </div>

            <div v-if="certificate.predicate">
              <Badge :variant="getScoreVariant(certificate.final_score)" class="px-3 py-1 text-xs font-bold">
                {{ t('publicVerification.predicateValue', { predicate: certificate.predicate }) }}
              </Badge>
            </div>
          </div>
        </div>

        <div
          :class="[
            'p-6 sm:p-8',
            certificate.signatures.length > 0 ? 'border-b border-slate-200' : '',
          ]"
        >
          <h2 class="text-lg font-extrabold tracking-tight text-navy-internity sm:text-xl">
            {{ t('publicVerification.sections.institution') }}
          </h2>

          <dl class="mt-5 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            <div>
              <dt class="text-xs font-semibold text-slate-600">{{ t('publicVerification.school') }}</dt>
              <dd class="mt-1 text-base font-bold text-navy-internity">
                {{ certificate.school.name || '-' }}
              </dd>
              <dd v-if="certificate.school.npsn" class="mt-0.5 font-mono text-xs font-medium tabular-nums text-slate-600">
                {{ t('publicVerification.npsn') }}: {{ certificate.school.npsn }}
              </dd>
            </div>

            <div>
              <dt class="text-xs font-semibold text-slate-600">{{ t('publicVerification.company') }}</dt>
              <dd class="mt-1 text-base font-bold text-navy-internity">
                {{ certificate.company.name || '-' }}
              </dd>
            </div>

            <div>
              <dt class="text-xs font-semibold text-slate-600">{{ t('publicVerification.certificateType') }}</dt>
              <dd class="mt-1 text-base font-bold text-navy-internity">
                {{ typeLabel(certificate.type) }}
              </dd>
            </div>

            <div>
              <dt class="text-xs font-semibold text-slate-600">{{ t('publicVerification.issueDate') }}</dt>
              <dd class="mt-1 text-base font-bold tabular-nums text-navy-internity">
                {{ certificate.issue_date ? formatDateLong(certificate.issue_date) : '-' }}
              </dd>
            </div>
          </dl>
        </div>

        <div v-if="certificate.signatures.length > 0" class="bg-slate-50/70 p-6 sm:p-8">
          <div>
            <h2 class="text-lg font-extrabold tracking-tight text-navy-internity sm:text-xl">
              {{ t('publicVerification.signatures') }}
            </h2>
            <p class="mt-1 text-sm text-slate-600">
              {{ t('publicVerification.sections.signaturesDescription') }}
            </p>
          </div>

          <ul class="mt-5 divide-y divide-slate-200 border-t border-slate-200">
            <li
              v-for="(signature, index) in certificate.signatures"
              :key="`${signature.signer_name ?? 'signer'}-${index}`"
              class="flex flex-col gap-3 py-4 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div class="flex items-start gap-3">
                <span class="mt-0.5 shrink-0" aria-hidden="true">
                  <BadgeCheck v-if="signature.status === 'signed'" class="size-5 text-teal-internity" />
                  <Clock v-else-if="signature.status === 'pending'" class="size-5 text-amber-600" />
                  <CircleX v-else class="size-5 text-red-600" />
                </span>
                <div class="space-y-0.5">
                  <p class="text-base font-bold text-navy-internity">{{ signature.signer_name || '-' }}</p>
                  <p class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                    <span v-if="signature.signer_nip" class="font-mono tabular-nums">
                      {{ t('publicVerification.nip', { nip: signature.signer_nip }) }}
                    </span>
                    <span v-if="signature.signer_nip && signature.provider" aria-hidden="true">·</span>
                    <span v-if="signature.provider">{{ signature.provider }}</span>
                  </p>
                </div>
              </div>

              <div class="flex items-center justify-between gap-3 pl-8 sm:flex-col sm:items-end sm:gap-1 sm:pl-0 sm:text-right">
                <Badge :variant="SIGNATURE_STATUS_VARIANTS[signature.status] ?? 'secondary'">
                  {{ t(`ui.certificate.signatureStatus.${signature.status}`) }}
                </Badge>
                <p class="text-xs font-medium tabular-nums text-slate-600">
                  {{ signature.signed_at ? formatDateLong(signature.signed_at) : t('publicVerification.notSignedYet') }}
                </p>
              </div>
            </li>
          </ul>
        </div>
      </article>

      <section
        v-else
        class="rounded-2xl border-2 border-navy-internity bg-white p-6 shadow-brutal-teal sm:p-8"
      >
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="space-y-1">
            <h2 class="text-lg font-extrabold text-navy-internity sm:text-xl">
              {{ t('publicVerification.notFoundCode') }}
            </h2>
            <p class="text-sm text-slate-600">
              {{ t('publicVerification.lookup.description') }}
            </p>
          </div>
          <code class="w-fit rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 font-mono text-sm font-bold text-red-800">
            {{ formattedVerificationCode || '-' }}
          </code>
        </div>
      </section>

      <section class="rounded-2xl border-2 border-navy-internity bg-teal-soft-internity/20 p-6 sm:p-8 print:hidden">
        <div class="space-y-1">
          <h2 id="lookup-heading" class="text-lg font-extrabold tracking-tight text-navy-internity sm:text-xl">
            {{ t('publicVerification.lookup.title') }}
          </h2>
          <p id="verification-code-help" class="text-sm leading-relaxed text-slate-700">
            {{ t('publicVerification.lookup.description') }}
          </p>
        </div>

        <search class="mt-5 block">
          <form aria-labelledby="lookup-heading" @submit.prevent="submitLookup">
            <Label for="verification-code-input" class="mb-2 block text-xs font-bold text-navy-internity">
              {{ t('publicVerification.lookup.label') }}
            </Label>
            <div class="flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <Input
                id="verification-code-input"
                ref="lookupInputEl"
                v-model="lookupInput"
                type="search"
                name="verification_code"
                enterkeyhint="search"
                autocorrect="off"
                autocapitalize="characters"
                spellcheck="false"
                aria-describedby="verification-code-help"
                :placeholder="t('publicVerification.lookup.placeholder')"
                class="h-auto flex-1 rounded-xl border-2 border-navy-internity bg-white px-4 py-3 font-mono text-base font-semibold tracking-wider text-navy-internity uppercase caret-teal-internity shadow-none placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:normal-case placeholder:text-slate-500 focus-visible:border-teal-internity focus-visible:ring-3 focus-visible:ring-teal-internity/25 md:text-base"
              />
              <Button
                type="submit"
                variant="teal"
                :disabled="isFetching"
                class="h-auto shrink-0 rounded-xl border-2 border-navy-internity px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-white shadow-brutal-navy-sm transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-teal-hover-internity active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:ring-teal-internity/50"
              >
                <Loader2 v-if="isFetching" class="size-4 animate-spin" aria-hidden="true" />
                <SearchIcon v-else class="size-4" aria-hidden="true" />
                {{ t('publicVerification.lookup.submit') }}
              </Button>
            </div>
          </form>
        </search>
      </section>
    </main>

    <footer class="rounded-t-3xl border-x-8 border-t-8 border-teal-internity bg-navy-internity text-white md:rounded-t-hero print:hidden">
      <div class="mx-auto max-w-7xl px-4 py-8 text-center text-xs text-teal-soft-internity/80 sm:px-6 sm:text-sm lg:px-8">
        {{ t('landing.footer.copyright') }}
      </div>
    </footer>
  </div>
</template>
