<script setup lang="ts">
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue';
import { formatDateLong } from '@/lib/date';
import { usePublicLegalDocumentQuery } from '@/hooks/LegalDocuments/legalDocument.queries';
import type { LegalDocumentType } from '@/types/LegalDocuments/legalDocument';
import { computed } from 'vue';
import { sanitizeHtml } from '@/lib/sanitize';

const route = useRoute();
const { t } = useI18n();
const type = computed(() => (route.params.type as string).replace(/-/g, '_') as LegalDocumentType);

const { data, isLoading } = usePublicLegalDocumentQuery(type);

const pageTitle = computed(() => {
  return type.value === 'terms_and_conditions' ? t('landing.legal.termsTitle') : t('landing.legal.privacyTitle');
});
</script>

<template>
  <div class="min-h-screen bg-white">
    <header class="bg-navy-internity py-6">
      <div class="container mx-auto flex items-center justify-between gap-3 px-4">
        <h1 class="text-2xl font-bold text-white">{{ pageTitle }}</h1>
        <LocaleSwitcher />
      </div>
    </header>

    <main class="container mx-auto px-4 py-12 max-w-4xl">
      <div v-if="isLoading" class="flex justify-center p-12">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
      </div>

      <div v-else-if="data?.data" class="prose prose-slate max-w-none">
        <div class="mb-8 border-b pb-4">
          <h2 class="text-3xl font-black text-navy-internity mb-2">{{ data.data.title }}</h2>
          <p class="text-slate-500">
            {{ t('landing.legal.version', { version: data.data.version }) }} | {{ t('landing.legal.updatedAt', { date: formatDateLong(data.data.updated_at) }) }}
          </p>
        </div>

        <div class="whitespace-pre-wrap text-slate-700 leading-relaxed font-sans" v-html="sanitizeHtml(data.data.content)"></div>
      </div>

      <div v-else class="text-center py-24 text-slate-500">
        {{ t('landing.legal.notFound') }}
      </div>
    </main>
  </div>
</template>
