<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useGeneratePairingShareUrlMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { toast } from '@/lib/toast';
import { Loader2, Link2, Copy, MessageCircle, X } from 'lucide-vue-next';
import type { PairingShareUrlResult } from '@/types/School/Guardians/guardian';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  studentId: number | null;
  studentName: string;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const targetPhone = ref('');
const phoneError = ref('');
const result = ref<PairingShareUrlResult | null>(null);

const { mutate: generateUrl, isPending } = useGeneratePairingShareUrlMutation();

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    targetPhone.value = '';
    phoneError.value = '';
    result.value = null;
  }
});

const handleGenerate = () => {
  if (!props.studentId) return;
  const phone = targetPhone.value.trim();
  if (phone.length > 30) {
    phoneError.value = t('schoolPeople.guardians.share.phoneMax');
    return;
  }
  phoneError.value = '';

  generateUrl({ studentId: props.studentId, payload: { target_phone: phone || null } }, {
    onSuccess: (res) => {
      result.value = res.data;
    }
  });
};

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(t('schoolPeople.guardians.share.copySuccess'));
  } catch {
    toast.error(t('schoolPeople.guardians.share.copyFailed'));
  }
};

const openWhatsapp = () => {
  if (result.value) window.open(result.value.whatsapp_url, '_blank', 'noopener');
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('schoolPeople.guardians.share.title') }}</DialogTitle>
        <DialogDescription>
          <i18n-t keypath="schoolPeople.guardians.share.description" tag="span" scope="global">
            <template #name><strong>{{ studentName }}</strong></template>
          </i18n-t>
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4">
        <div class="space-y-2">
          <Label for="target-phone">{{ t('schoolPeople.guardians.share.phoneLabel') }}</Label>
          <Input id="target-phone" v-model="targetPhone" :placeholder="t('schoolPeople.guardians.share.phonePlaceholder')" class="w-full" />
          <p v-if="phoneError" class="text-sm font-medium text-destructive">{{ phoneError }}</p>
        </div>

        <div v-if="result" class="space-y-3 rounded-md border bg-slate-50 p-4">
          <div class="space-y-1">
            <Label>{{ t('schoolPeople.guardians.share.link') }}</Label>
            <div class="flex gap-2">
              <Input :model-value="result.pairing_url" readonly class="w-full" />
              <Button type="button" variant="outline" size="icon" :title="t('schoolPeople.guardians.share.copyLink')" @click="copyText(result.pairing_url)">
                <Copy class="w-4 h-4" />
              </Button>
            </div>
          </div>
          <div class="space-y-1">
            <Label>{{ t('schoolPeople.guardians.share.shortCode') }}</Label>
            <div class="flex gap-2">
              <Input :model-value="result.short_code" readonly class="w-full font-mono tracking-widest" />
              <Button type="button" variant="outline" size="icon" :title="t('schoolPeople.guardians.share.copyCode')" @click="copyText(result.short_code)">
                <Copy class="w-4 h-4" />
              </Button>
            </div>
          </div>
          <Button type="button" variant="teal" class="w-full" @click="openWhatsapp">
            <MessageCircle class="w-4 h-4" />
            {{ t('schoolPeople.guardians.share.sendWhatsapp') }}
          </Button>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('schoolPeople.shared.close') }}
        </Button>
        <Button type="button" variant="navy" :disabled="isPending" @click="handleGenerate">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Link2 v-else class="w-4 h-4" />
          {{ result ? t('schoolPeople.guardians.share.regenerate') : t('schoolPeople.guardians.share.generate') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
