<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { ImagePlus, X } from '@lucide/vue';
import { Button } from '@/components/ui/button';

const props = withDefaults(defineProps<{
  modelValue?: File[];
  accept?: string;
  hint?: string;
  maxFiles?: number;
  disabled?: boolean;
}>(), {
  accept: 'image/jpeg,image/png',
  hint: undefined,
  maxFiles: undefined,
});

const { t } = useI18n();

const emit = defineEmits<{
  (e: 'update:modelValue', value: File[]): void;
}>();

const inputRef = ref<HTMLInputElement | null>(null);
const files = computed(() => props.modelValue ?? []);

/** Pratinjau dibuat dari object URL dan dilepas saat daftar berubah agar tidak bocor memori. */
const previews = ref<Array<{ key: string; url: string; name: string }>>([]);

const revokePreviews = () => {
  for (const preview of previews.value) URL.revokeObjectURL(preview.url);
};

watch(
  files,
  (current) => {
    revokePreviews();
    previews.value = current.map((file, index) => ({
      key: `${file.name}-${file.size}-${index}`,
      url: URL.createObjectURL(file),
      name: file.name,
    }));
  },
  { immediate: true },
);

onBeforeUnmount(revokePreviews);

const openPicker = () => inputRef.value?.click();

const isSingle = computed(() => props.maxFiles === 1);

const onChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const picked = Array.from(input.files ?? []);
  if (picked.length > 0) emit('update:modelValue', isSingle.value ? [picked[0]] : [...files.value, ...picked]);
  /** Reset agar berkas yang sama dapat dipilih ulang setelah dihapus. */
  input.value = '';
};

const removeAt = (index: number) => {
  emit('update:modelValue', files.value.filter((_, i) => i !== index));
};

const formatSize = (size: number) => (size >= 1024 * 1024 ? `${(size / (1024 * 1024)).toFixed(1)} MB` : `${Math.ceil(size / 1024)} KB`);
</script>

<template>
  <div class="space-y-3">
    <input ref="inputRef" type="file" :accept="accept" :multiple="!isSingle" class="hidden" :disabled="disabled" @change="onChange" />

    <button
      type="button"
      class="flex w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition-colors hover:border-teal-internity hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
      :disabled="disabled"
      @click="openPicker"
    >
      <ImagePlus class="w-7 h-7 text-teal-internity" />
      <span class="text-sm font-semibold text-navy-internity">{{ t('ui.image.pick') }}</span>
      <span class="text-xs text-slate-500">{{ hint || t('ui.image.hint') }}</span>
    </button>

    <ul v-if="previews.length" class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      <li v-for="(preview, index) in previews" :key="preview.key" class="group relative overflow-hidden rounded-md border border-slate-200 bg-white">
        <img :src="preview.url" :alt="preview.name" class="h-28 w-full object-cover" />
        <div class="px-2 py-1">
          <p class="truncate text-xs font-medium text-slate-700" :title="preview.name">{{ preview.name }}</p>
          <p class="text-xs text-slate-400">{{ formatSize(files[index]?.size ?? 0) }}</p>
        </div>
        <Button
          type="button"
          size="icon"
          variant="destructive"
          class="absolute right-1 top-1"
          :title="t('ui.image.remove')"
          :disabled="disabled"
          @click="removeAt(index)"
        >
          <X class="w-4 h-4" />
        </Button>
      </li>
    </ul>
  </div>
</template>
