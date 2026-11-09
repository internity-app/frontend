<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Download, FileText } from '@lucide/vue';
import { formatFileSize } from '@/lib/file';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const props = defineProps<{
  open: boolean;
  url: string;
  kind: 'image' | 'document';
  fileName: string | null;
  fileSize: number | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const title = computed(() => props.fileName ?? (props.kind === 'image' ? t('chats.bubble.image') : t('chats.bubble.document')));
const isPdf = computed(() => props.kind === 'document' && props.fileName?.toLowerCase().endsWith('.pdf') === true);
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle class="truncate pr-6">{{ title }}</DialogTitle>
        <DialogDescription>{{ formatFileSize(fileSize) }}</DialogDescription>
      </DialogHeader>

      <img v-if="kind === 'image'" :src="url" :alt="title" class="max-h-96 w-full rounded-lg object-contain md:max-h-160" />
      <iframe v-else-if="isPdf" :src="url" :title="title" class="h-96 w-full rounded-lg border border-slate-200 md:h-160"></iframe>
      <div v-else class="flex flex-col items-center gap-2 rounded-lg bg-slate-50 py-10 text-slate-500">
        <FileText class="w-10 h-10" />
        <p class="text-sm">{{ t('chats.attachment.noPreview') }}</p>
      </div>

      <div class="flex justify-end">
        <Button as-child variant="gradientTeal">
          <a :href="url" :download="fileName ?? undefined" target="_blank" rel="noopener noreferrer">
            <Download class="w-4 h-4" /> {{ t('chats.attachment.download') }}
          </a>
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
