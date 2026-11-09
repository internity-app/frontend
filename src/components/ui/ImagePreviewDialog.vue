<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useEventListener } from '@vueuse/core';
import { ChevronLeft, ChevronRight, Download, ImageOff } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { PreviewImage } from '@/types/Common/imagePreview';

const props = withDefaults(defineProps<{
  open: boolean;
  images: PreviewImage[];
  startIndex?: number;
}>(), {
  startIndex: 0,
});

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const index = ref(0);
const failedUrl = ref<string | null>(null);

const current = computed(() => props.images[index.value] ?? null);
const hasMany = computed(() => props.images.length > 1);
const isFailed = computed(() => !!current.value && failedUrl.value === current.value.url);

watch(
  () => [props.open, props.startIndex, props.images] as const,
  ([isOpen, start]) => {
    if (!isOpen) return;
    index.value = Math.min(Math.max(start, 0), Math.max(props.images.length - 1, 0));
    failedUrl.value = null;
  },
  { immediate: true },
);

const go = (step: number) => {
  const total = props.images.length;
  if (total < 2) return;
  index.value = (index.value + step + total) % total;
};

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if (!props.open || !hasMany.value) return;
  if (event.key === 'ArrowLeft') go(-1);
  if (event.key === 'ArrowRight') go(1);
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle class="truncate pr-6">{{ current?.title }}</DialogTitle>
        <DialogDescription>{{ t('ui.imagePreview.description') }}</DialogDescription>
      </DialogHeader>

      <div v-if="current" class="flex items-center justify-center rounded-lg bg-slate-50">
        <img
          v-if="!isFailed"
          :key="current.url"
          :src="current.url"
          :alt="current.title"
          class="max-h-96 w-full rounded-lg object-contain md:max-h-160"
          @error="failedUrl = current.url"
        />
        <div v-else class="flex flex-col items-center gap-2 py-16 text-slate-400">
          <ImageOff class="w-10 h-10" />
          <p class="text-sm">{{ t('ui.imagePreview.loadFailed') }}</p>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <div v-if="hasMany" class="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon" :title="t('ui.imagePreview.previous')" @click="go(-1)">
            <ChevronLeft class="w-4 h-4" />
          </Button>
          <span class="text-sm text-slate-500">{{ t('ui.imagePreview.position', { current: index + 1, total: images.length }) }}</span>
          <Button type="button" variant="outline" size="icon" :title="t('ui.imagePreview.next')" @click="go(1)">
            <ChevronRight class="w-4 h-4" />
          </Button>
        </div>
        <div v-else></div>

        <Button v-if="current" as-child variant="gradientTeal">
          <a :href="current.url" :download="current.title" target="_blank" rel="noopener noreferrer">
            <Download class="w-4 h-4" /> {{ t('ui.imagePreview.openOriginal') }}
          </a>
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
