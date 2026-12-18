<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { ArrowRight, CheckCircle2, Loader2, QrCode, ScanQrCode, UserRound } from '@lucide/vue';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { usePairingPreviewQuery } from '@/hooks/Pairing/pairing.queries';
import { toast } from '@/lib/toast';

const PAIRING_PATH = /\/pair\/([A-Za-z0-9_-]{1,64})\/?$/;

const extractPairingCode = (input: string): string => {
  const trimmed = input.trim();
  try {
    const match = new URL(trimmed).pathname.match(PAIRING_PATH);
    if (match?.[1]) return match[1].toUpperCase();
  } catch {
  }
  return trimmed.toUpperCase();
};

const props = defineProps<{
  open: boolean;
  initialCode?: string;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'submit', code: string): void;
  (e: 'scan-qr'): void;
}>();

const { t } = useI18n();
const rawCode = ref('');
const checkedCode = ref('');

const { data: previewResponse, isFetching: isPreviewing } = usePairingPreviewQuery(checkedCode);

const preview = computed(() => {
  const item = previewResponse.value?.data;
  return item?.is_valid ? item : null;
});

const normalizedCode = computed(() => extractPairingCode(rawCode.value));

watch(() => props.open, (isOpen) => {
  if (isOpen && props.initialCode) {
    const code = extractPairingCode(props.initialCode);
    rawCode.value = code;
    if (code.length === 6) {
      checkedCode.value = code;
    }
    return;
  }
  if (!isOpen) {
    rawCode.value = '';
    checkedCode.value = '';
  }
});

watch(rawCode, () => {
  if (checkedCode.value && normalizedCode.value !== checkedCode.value) {
    checkedCode.value = '';
  }
});

const handleCheckStudent = () => {
  if (normalizedCode.value.length !== 6) {
    toast.error(t('pairing.code.length'));
    return;
  }
  checkedCode.value = normalizedCode.value;
};

const handleProceedRegister = () => {
  const code = checkedCode.value || normalizedCode.value;
  if (code.length !== 6) {
    toast.error(t('pairing.code.length'));
    return;
  }
  emit('submit', code);
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('pairing.title') }}</DialogTitle>
        <DialogDescription>{{ t('pairing.code.subtitle') }}</DialogDescription>
      </DialogHeader>

      <form class="space-y-4" @submit.prevent="preview ? handleProceedRegister() : handleCheckStudent()">
        <div class="space-y-2">
          <Label for="guardian_pairing_code">{{ t('pairing.code.label') }}</Label>
          <div class="relative flex items-center">
            <QrCode class="pointer-events-none absolute left-3.5 size-4 text-slate-400" />
            <Input
              id="guardian_pairing_code"
              v-model="rawCode"
              type="text"
              autocomplete="off"
              :placeholder="t('pairing.code.label')"
              class="h-11 rounded-xl pl-10 pr-11 font-mono tracking-widest uppercase"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              :title="t('pairing.modal.scanQr')"
              class="absolute right-2 text-teal-internity hover:bg-teal-soft-internity/40 hover:text-teal-dark-internity"
              @click="emit('scan-qr')"
            >
              <ScanQrCode class="size-4" />
            </Button>
          </div>
          <p class="text-xs text-slate-500">{{ t('pairing.code.hint') }}</p>
        </div>

        <div
          v-if="preview"
          class="space-y-3 rounded-xl border border-teal-internity/25 bg-teal-soft-internity/20 p-4"
        >
          <div class="flex items-center gap-3">
            <div class="flex size-11 shrink-0 items-center justify-center rounded-full bg-teal-internity/15 text-teal-internity">
              <UserRound class="size-5" />
            </div>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-bold text-navy-internity">{{ preview.student_name }}</p>
              <Badge variant="success" class="mt-1 gap-1 text-xs">
                <CheckCircle2 class="size-3" />
                {{ t('pairing.preview.valid') }}
              </Badge>
            </div>
          </div>

          <div class="space-y-1.5 border-t border-teal-internity/15 pt-3 text-xs">
            <div v-if="preview.school_name" class="flex items-start justify-between gap-3">
              <span class="text-slate-500">{{ t('pairing.modal.school') }}</span>
              <span class="text-right font-semibold text-navy-internity">{{ preview.school_name }}</span>
            </div>
            <div v-if="preview.class_name" class="flex items-start justify-between gap-3">
              <span class="text-slate-500">{{ t('pairing.modal.class') }}</span>
              <span class="text-right font-semibold text-navy-internity">{{ preview.class_name }}</span>
            </div>
          </div>
        </div>

        <DialogFooter v-if="!preview" class="grid grid-cols-2 gap-2.5 sm:justify-stretch">
          <Button
            type="button"
            variant="teal"
            class="w-full rounded-xl"
            @click="emit('scan-qr')"
          >
            <ScanQrCode class="size-4" />
            <span>{{ t('pairing.modal.scanQr') }}</span>
          </Button>
          <Button
            type="submit"
            variant="outline"
            class="w-full rounded-xl"
            :disabled="isPreviewing"
          >
            <Loader2 v-if="isPreviewing" class="size-4 animate-spin" />
            <span>{{ t('pairing.modal.checkStudent') }}</span>
          </Button>
        </DialogFooter>

        <DialogFooter v-else class="flex-col gap-2 sm:flex-col">
          <Button type="submit" variant="teal" class="w-full rounded-xl">
            <span>{{ t('pairing.registerTitle') }}</span>
            <ArrowRight class="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            class="w-full rounded-xl"
            @click="emit('update:open', false)"
          >
            {{ t('pairing.modal.alreadyHaveAccount') }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
