<script setup lang="ts">
import { ref, watch } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { usePublicLegalDocumentQuery } from '@/hooks/LegalDocuments/legalDocument.queries';
import { useSubmitLegalDocumentConsentMutation } from '@/hooks/LegalDocuments/legalDocument.mutations';
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FileText, Loader2 } from 'lucide-vue-next';

const authStore = useAuthStore();
const isOpen = ref(false);
const currentDocumentId = ref<number | null>(null);
const currentDocumentType = ref<'terms_and_conditions' | 'privacy_policy' | null>(null);

// Watch for pending consents in authStore (this assumes we will add pendingLegalDocuments to authStore)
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

// We fetch the full content of the document they need to consent to
const { data, isLoading } = usePublicLegalDocumentQuery(
  currentDocumentType as unknown as import('vue').Ref<import('@/types/LegalDocuments/legalDocument').LegalDocumentType>
);

const { mutate: submitConsent, isPending } = useSubmitLegalDocumentConsentMutation();

const handleConsent = () => {
  if (!currentDocumentId.value) return;
  
  submitConsent(currentDocumentId.value, {
    onSuccess: () => {
      // Remove the consented document from the store's pending list
      if (authStore.pendingLegalDocuments) {
        authStore.pendingLegalDocuments = authStore.pendingLegalDocuments.filter(d => d.id !== currentDocumentId.value);
      }
    }
  });
};
</script>

<template>
  <Dialog :open="isOpen">
    <!-- Overlay block and hide close button -->
    <DialogContent 
      class="sm:max-w-3xl w-full max-h-screen overflow-hidden flex flex-col"
      @interact-outside="(e: Event) => e.preventDefault()"
      @escape-keydown="(e: KeyboardEvent) => e.preventDefault()"
      :show-close="false"
    >
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2 text-xl text-navy-internity">
          <FileText class="w-6 h-6 text-teal-internity" />
          Pembaruan Dokumen Legal
        </DialogTitle>
        <DialogDescription>
          Kami telah memperbarui dokumen legal kami. Anda diwajibkan untuk membaca dan menyetujuinya untuk melanjutkan penggunaan aplikasi.
        </DialogDescription>
      </DialogHeader>

      <div class="flex-1 overflow-y-auto pr-2 my-4 bg-slate-50 border rounded-md p-4">
        <div v-if="isLoading" class="flex justify-center py-12">
          <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
        </div>
        <div v-else-if="data?.data" class="space-y-4">
          <div>
            <h3 class="text-lg font-bold text-slate-800">{{ data.data.title }}</h3>
            <p class="text-xs text-slate-500 mb-4">Versi: {{ data.data.version }}</p>
          </div>
          <div class="prose prose-sm prose-slate max-w-none whitespace-pre-wrap font-sans" v-html="data.data.content"></div>
        </div>
      </div>

      <DialogFooter class="sm:justify-end gap-2">
        <!-- Cannot cancel, forced consent -->
        <Button variant="navy" @click="handleConsent" :disabled="isPending || isLoading">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          Saya Membaca dan Setuju
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
