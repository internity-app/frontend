<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { ImageIcon, Paperclip } from '@lucide/vue';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { isImageFile, resolveStorageUrl } from '@/lib/file';
import type { FileAttachment } from '@/types/api';

const props = defineProps<{
  file: FileAttachment;
  /** Daftar lampiran satu kelompok; foto di dalamnya bisa digeser di dialog pratinjau. */
  gallery?: FileAttachment[];
  label?: string;
}>();

const { t } = useI18n();
const { open, images, startIndex, show } = useImagePreview();

const url = computed(() => resolveStorageUrl(props.file.file_path));
const title = computed(() => props.label || props.file.file_name || t('ui.fileLink.fallbackName'));
const isImage = computed(() => isImageFile(props.file));

const openPreview = () => {
  const group = (props.gallery ?? [props.file]).filter((item) => isImageFile(item) && item.file_path);
  const list = group.length > 0 ? group : [props.file];
  show(
    list.map((item) => ({ url: resolveStorageUrl(item.file_path), title: item.file_name || t('ui.fileLink.fallbackName') })),
    Math.max(list.findIndex((item) => item.id === props.file.id), 0),
  );
};
</script>

<template>
  <button
    v-if="isImage && url"
    type="button"
    class="inline-flex max-w-full cursor-pointer items-center gap-1.5 text-left text-teal-internity underline-offset-2 hover:underline"
    @click="openPreview"
  >
    <ImageIcon class="w-4 h-4 shrink-0" />
    <span class="truncate">{{ title }}</span>
  </button>
  <a
    v-else-if="url"
    :href="url"
    target="_blank"
    rel="noopener noreferrer"
    class="inline-flex max-w-full items-center gap-1.5 text-teal-internity underline-offset-2 hover:underline"
  >
    <Paperclip class="w-4 h-4 shrink-0" />
    <span class="truncate">{{ title }}</span>
  </a>
  <span v-else class="inline-flex items-center gap-1.5 text-slate-500">
    <Paperclip class="w-4 h-4 shrink-0" />
    <span class="truncate">{{ title }}</span>
  </span>
  <ImagePreviewDialog v-model:open="open" :images="images" :start-index="startIndex" />
</template>
