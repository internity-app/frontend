<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import { CircleAlert, Trash2 } from '@lucide/vue';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { ConfirmOptions } from '@/lib/confirm';

interface ConfirmEventDetail extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

const { t } = useI18n();
const isOpen = ref(false);
const options = ref<ConfirmEventDetail | null>(null);
const isDestructive = computed(() => (options.value?.variant ?? 'destructive') === 'destructive');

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
    <DialogContent class="z-70 sm:max-w-md" overlay-class="z-70">
      <div class="flex items-start gap-4">
        <span :class="['flex size-11 shrink-0 items-center justify-center rounded-xl', isDestructive ? 'bg-red-50 text-red-600' : 'bg-teal-internity/10 text-teal-internity']">
          <Trash2 v-if="isDestructive" class="size-5" />
          <CircleAlert v-else class="size-5" />
        </span>
        <DialogHeader class="pr-6 text-left">
          <DialogTitle>{{ options?.title || t('ui.confirm.title') }}</DialogTitle>
          <DialogDescription>
            {{ options?.message }}
          </DialogDescription>
        </DialogHeader>
      </div>
      <DialogFooter class="mt-2 gap-2 border-t border-slate-100 pt-4 sm:justify-end">
        <Button variant="outline" @click="handleCancel">
          {{ options?.cancelText || t('ui.confirm.cancel') }}
        </Button>
        <Button :variant="options?.variant || 'destructive'" @click="handleConfirm">
          <Trash2 v-if="isDestructive" />
          {{ options?.confirmText || t('ui.confirm.confirm') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
