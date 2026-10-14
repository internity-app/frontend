<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import { X } from 'lucide-vue-next';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { ConfirmOptions } from '@/lib/confirm';

interface ConfirmEventDetail extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

const { t } = useI18n();
const isOpen = ref(false);
const options = ref<ConfirmEventDetail | null>(null);

const handleConfirmEvent = (event: Event) => {
  const customEvent = event as CustomEvent<ConfirmEventDetail>;
  options.value = customEvent.detail;
  isOpen.value = true;
};

const handleConfirm = () => {
  isOpen.value = false;
  if (options.value?.resolve) options.value.resolve(true);
};

const handleCancel = () => {
  isOpen.value = false;
  if (options.value?.resolve) options.value.resolve(false);
};

onMounted(() => {
  window.addEventListener('app:confirm', handleConfirmEvent);
});

onBeforeUnmount(() => {
  window.removeEventListener('app:confirm', handleConfirmEvent);
});
</script>

<template>
  <Dialog :open="isOpen" @update:open="val => { if (!val) handleCancel(); }">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ options?.title || t('ui.confirm.title') }}</DialogTitle>
        <DialogDescription>
          {{ options?.message }}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter class="sm:justify-end gap-2 mt-4">
        <Button variant="outline" @click="handleCancel">
          <X class="w-4 h-4" />
          {{ options?.cancelText || t('ui.confirm.cancel') }}
        </Button>
        <Button :variant="options?.variant || 'destructive'" @click="handleConfirm">
          {{ options?.confirmText || t('ui.confirm.confirm') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
