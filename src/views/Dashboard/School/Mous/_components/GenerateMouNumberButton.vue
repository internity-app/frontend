<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth';
import { useGenerateLetterNumberMutation } from '@/hooks/School/LetterNumbering/letterNumbering.mutations';
import { Hash, Loader2 } from 'lucide-vue-next';

const emit = defineEmits<{
  (e: 'generated', letterNumber: string): void;
}>();

const { t } = useI18n();
const authStore = useAuthStore();

/** Sama dengan GenerateLetterNumberRequest::authorize() di backend. */
const canGenerate = computed(() => authStore.hasPermission('letter-numbering-formats:read')
  || authStore.hasPermission('letter-numbering-formats:create')
  || authStore.hasPermission('mous:create')
  || authStore.hasPermission('mous:update'));

const { mutate, isPending } = useGenerateLetterNumberMutation();

const generate = () => mutate({ document_type: 'mou' }, {
  onSuccess: (res) => emit('generated', res.data.letter_number),
});
</script>

<template>
  <Button v-if="canGenerate" type="button" variant="outline" :disabled="isPending" @click="generate">
    <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
    <Hash v-else class="w-4 h-4" />
    {{ t('schoolMous.form.generateNumber') }}
  </Button>
</template>
