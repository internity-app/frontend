<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { sanitizeHtml } from '@/lib/sanitize';
import type { LegalDocumentType } from '@/types/LegalDocuments/legalDocument';
import { usePublicLegalDocumentQuery } from '@/hooks/LegalDocuments/legalDocument.queries';
import { useSubmitLegalDocumentConsentMutation } from '@/hooks/LegalDocuments/legalDocument.mutations';
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FileText, Loader2 } from 'lucide-vue-next';

const { t } = useI18n();
const authStore = useAuthStore();
const isOpen = ref(false);
const currentDocumentId = ref<number | null>(null);
const currentDocumentType = ref<LegalDocumentType | null>(null);

watch(() => authStore.pendingLegalDocuments, (docs) => {
  if (docs && docs.length > 0) {
    const doc = docs[0];
    currentDocumentId.value = doc.id;
    currentDocumentType.value = doc.type;
    isOpen.value = true;
  } else {
    isOpen.value = false;
    currentDocumentId.value = null;
    currentDocumentType.value = null;
  }
}, { immediate: true, deep: true });

const { data, isLoading } = usePublicLegalDocumentQuery(currentDocumentType);

const { mutate: submitConsent, isPending } = useSubmitLegalDocumentConsentMutation();

const handleConsent = () => {
  if (!currentDocumentId.value) return;
  
  submitConsent(currentDocumentId.value, {
    onSuccess: () => {
      if (authStore.pendingLegalDocuments) {
        authStore.pendingLegalDocuments = authStore.pendingLegalDocuments.filter(d => d.id !== currentDocumentId.value);
      }
    }
  });
};
</script>

<template>
  <Dialog :open="isOpen">
    <DialogContent 
      class="sm:max-w-3xl overflow-hidden flex flex-col"
      @interact-outside="(e: Event) => e.preventDefault()"
      @escape-keydown="(e: KeyboardEvent) => e.preventDefault()"
      :show-close="false"
    >
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2 text-xl text-navy-internity">
          <FileText class="w-6 h-6 text-teal-internity" />
          {{ t('layout.legalConsent.title') }}
        </DialogTitle>
        <DialogDescription>
          {{ t('layout.legalConsent.description') }}
        </DialogDescription>
      </DialogHeader>

      <div class="min-h-0 flex-1 overflow-y-auto pr-2 my-4 bg-slate-50 border rounded-md p-4">
        <div v-if="isLoading" class="flex justify-center py-12">
          <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
        </div>
        <div v-else-if="data?.data" class="space-y-4">
          <div>
            <h3 class="text-lg font-bold text-slate-800">{{ data.data.title }}</h3>
            <p class="text-xs text-slate-500 mb-4">{{ t('layout.legalConsent.version', { version: data.data.version }) }}</p>
          </div>
          <div class="prose prose-sm prose-slate max-w-none whitespace-pre-wrap font-sans" v-html="sanitizeHtml(data.data.content)"></div>
        </div>
      </div>

      <DialogFooter class="sm:justify-end gap-2">
        <Button variant="navy" @click="handleConsent" :disabled="isPending || isLoading">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          {{ t('layout.legalConsent.agree') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
