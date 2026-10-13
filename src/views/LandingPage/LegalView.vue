<script setup lang="ts">
import { useRoute } from 'vue-router';
import { usePublicLegalDocumentQuery } from '@/hooks/LegalDocuments/legalDocument.queries';
import type { LegalDocumentType } from '@/types/LegalDocuments/legalDocument';
import { computed } from 'vue';
import { sanitizeHtml } from '@/lib/sanitize';

const route = useRoute();
const type = computed(() => (route.params.type as string).replace(/-/g, '_') as LegalDocumentType);

const { data, isLoading } = usePublicLegalDocumentQuery(type);

const pageTitle = computed(() => {
  return type.value === 'terms_and_conditions' ? 'Syarat & Ketentuan' : 'Kebijakan Privasi';
});
</script>

<template>
  <div class="min-h-screen bg-white">
    <header class="bg-navy-internity py-6">
      <div class="container mx-auto px-4">
        <h1 class="text-2xl font-bold text-white">{{ pageTitle }}</h1>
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
            Versi: {{ data.data.version }} | Terakhir diperbarui: {{ new Date(data.data.updated_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }) }}
          </p>
        </div>

        <div class="whitespace-pre-wrap text-slate-700 leading-relaxed font-sans" v-html="sanitizeHtml(data.data.content)"></div>
      </div>

      <div v-else class="text-center py-24 text-slate-500">
        Dokumen tidak ditemukan atau belum dipublikasikan.
      </div>
    </main>
  </div>
</template>
