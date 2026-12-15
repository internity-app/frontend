<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { ArrowLeft, Calendar, FileText, Loader2, ShieldCheck } from '@lucide/vue';
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue';
import { formatDateLong } from '@/lib/date';
import { renderSafeMarkdown } from '@/lib/markdown';
import { usePublicLegalDocumentQuery } from '@/hooks/LegalDocuments/legalDocument.queries';
import { usePageTitle } from '@/composables/Common/usePageTitle';
import type { LegalDocumentType } from '@/types/LegalDocuments/legalDocument';
import internityLogoTransparent from '@/assets/InternityLogoTransparant.svg';

const route = useRoute();
const { t } = useI18n();
const authStore = useAuthStore();
const authTargetRoute = computed(() => ({ name: authStore.isAuthenticated ? 'dashboard' : 'login' }));

const LEGAL_TYPE_ALIAS: Record<string, LegalDocumentType> = {
  privacy: 'privacy_policy',
  privacy_policy: 'privacy_policy',
  terms: 'terms_and_conditions',
  terms_and_conditions: 'terms_and_conditions',
};

const type = computed<LegalDocumentType>(() => {
  const raw = String(route.params.type ?? '').replace(/-/g, '_').toLowerCase();
  return LEGAL_TYPE_ALIAS[raw] ?? 'privacy_policy';
});

const { data, isLoading } = usePublicLegalDocumentQuery(type);

const pageTitle = computed(() =>
  type.value === 'terms_and_conditions' ? t('landing.legal.termsTitle') : t('landing.legal.privacyTitle'),
);

usePageTitle(pageTitle);
</script>

<template>
  <div class="flex min-h-screen flex-col bg-white text-navy-internity">
    <div class="sticky top-4 z-40 mx-auto -mb-20 w-full max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
      <header class="rounded-full border border-navy-internity bg-white px-4 py-2.5 text-navy-internity shadow-brutal-teal sm:px-6">
        <div class="flex items-center justify-between gap-4">
          <RouterLink :to="{ name: 'landing' }" class="flex shrink-0 items-center gap-2.5">
            <img :src="internityLogoTransparent" :alt="t('landing.logoAlt')" class="size-7 object-contain" />
            <span class="text-xl font-extrabold tracking-tight text-navy-internity">{{ t('landing.brand') }}</span>
          </RouterLink>

          <div class="flex items-center gap-3">
            <LocaleSwitcher />
            <RouterLink
              :to="authTargetRoute"
              class="inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-navy-internity px-5 text-sm font-semibold text-white shadow-brutal-teal-sm transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-teal-deep-internity active:translate-x-1 active:translate-y-1 active:shadow-none sm:text-base"
            >
              {{ authStore.isAuthenticated ? t('landing.nav.dashboard') : t('landing.nav.login') }}
            </RouterLink>
          </div>
        </div>
      </header>
    </div>

    <section class="relative overflow-hidden rounded-b-3xl bg-navy-internity pt-32 pb-14 text-white md:rounded-b-4xl md:pt-36 md:pb-16">
      <div class="pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-teal-internity/25 blur-3xl"></div>
      <div class="pointer-events-none absolute right-0 bottom-0 size-80 rounded-full bg-teal-deep-internity/35 blur-3xl"></div>

      <div class="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div class="mb-5">
          <RouterLink
            :to="{ name: 'landing' }"
            class="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-300 transition-colors hover:text-white"
          >
            <ArrowLeft class="size-4" />
            <span>{{ t('landing.changelog.back') }}</span>
          </RouterLink>
        </div>

        <div class="inline-flex items-center gap-2 rounded-full border border-teal-internity/40 bg-teal-internity/15 px-4 py-1.5 text-sm font-semibold text-teal-soft-internity">
          <ShieldCheck class="size-4" />
          <span>{{ t('landing.footer.legal') }}</span>
        </div>

        <h1 class="mt-4 text-hero-mobile font-extrabold tracking-tight text-white sm:text-7xl lg:text-hero">
          {{ pageTitle }}
        </h1>
      </div>
    </section>

    <main class="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
      <div v-if="isLoading" class="flex justify-center py-16">
        <Loader2 class="size-8 animate-spin text-teal-internity" />
      </div>

      <article
        v-else-if="data?.data"
        class="space-y-6 rounded-2xl border-2 border-navy-internity bg-white p-6 shadow-brutal-teal sm:p-10"
      >
        <div class="space-y-3 border-b border-slate-200 pb-6">
          <h2 class="text-2xl font-extrabold text-navy-internity sm:text-3xl">
            {{ data.data.title }}
          </h2>
          <div class="flex flex-wrap items-center gap-2.5">
            <span class="inline-flex items-center rounded-full bg-navy-internity px-3.5 py-1 text-xs font-bold text-white">
              {{ t('landing.legal.version', { version: data.data.version }) }}
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-full border border-teal-internity bg-teal-soft-internity/40 px-3.5 py-1 text-xs font-semibold text-navy-internity">
              <Calendar class="size-3.5 text-teal-internity" />
              {{ t('landing.legal.updatedAt', { date: formatDateLong(data.data.updated_at) }) }}
            </span>
          </div>
        </div>

        <div
          class="legal-markdown"
          v-html="renderSafeMarkdown(data.data.content)"
        ></div>
      </article>

      <div
        v-else
        class="flex flex-col items-center gap-3 rounded-2xl border-2 border-navy-internity bg-white py-16 text-center shadow-brutal-teal"
      >
        <FileText class="size-10 text-teal-internity" />
        <p class="text-sm font-medium text-slate-600 sm:text-base">{{ t('landing.legal.notFound') }}</p>
      </div>
    </main>

    <footer class="rounded-t-3xl border-x-8 border-t-8 border-teal-internity bg-navy-internity text-white md:rounded-t-hero">
      <div class="mx-auto max-w-7xl px-4 py-8 text-center text-xs text-slate-400 sm:px-6 sm:text-sm lg:px-8">
        {{ t('landing.footer.copyright') }}
      </div>
    </footer>
  </div>
</template>
