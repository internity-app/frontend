<script setup lang="ts">
import { ref } from 'vue';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { FileSpreadsheet, UploadCloud, X } from 'lucide-vue-next';

/** Mengikuti aturan Import*Request di backend: mimes:xlsx,xls,csv, max:10240 (KB). */
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const importFileSchema = z
  .instanceof(File, { message: 'Pilih file terlebih dahulu.' })
  .refine((file) => /\.(xlsx|xls|csv)$/i.test(file.name), 'Format file harus .xlsx, .xls, atau .csv.')
  .refine((file) => file.size <= MAX_FILE_SIZE, 'Ukuran file maksimal 10 MB.');

const props = defineProps<{
  modelValue: File | null;
  error?: string | null;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: File | null): void;
  (e: 'update:error', value: string | null): void;
}>();

const fileInput = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);

const pick = (file: File | undefined) => {
  if (!file) return;
  const result = importFileSchema.safeParse(file);
  if (!result.success) {
    emit('update:modelValue', null);
    emit('update:error', result.error.issues[0]?.message ?? 'File tidak valid.');
    return;
  }
  emit('update:error', null);
  emit('update:modelValue', file);
};

const onChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  pick(target.files?.[0]);
  target.value = '';
};

const onDrop = (event: DragEvent) => {
  isDragging.value = false;
  if (props.disabled) return;
  pick(event.dataTransfer?.files?.[0]);
};

const clear = () => {
  emit('update:modelValue', null);
  emit('update:error', null);
};

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
</script>

<template>
  <div class="space-y-2">
    <input ref="fileInput" type="file" class="hidden" accept=".xlsx,.xls,.csv" @change="onChange" />

    <div
      v-if="modelValue"
      class="flex items-center gap-3 rounded-lg border border-teal-200 bg-teal-50 p-3"
    >
      <div class="rounded-md bg-white p-2 text-teal-internity">
        <FileSpreadsheet class="w-5 h-5" />
      </div>
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-semibold text-navy-internity">{{ modelValue.name }}</p>
        <p class="text-xs text-slate-500">{{ formatSize(modelValue.size) }}</p>
      </div>
      <Button type="button" variant="ghost" size="icon" :disabled="disabled" aria-label="Hapus file" @click="clear">
        <X class="w-4 h-4" />
      </Button>
    </div>

    <button
      v-else
      type="button"
      class="flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60"
      :class="isDragging ? 'border-teal-internity bg-teal-50' : error ? 'border-red-300 bg-red-50' : 'border-slate-300 hover:bg-slate-50'"
      :disabled="disabled"
      @click="fileInput?.click()"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="onDrop"
    >
      <span class="rounded-full bg-slate-100 p-3 text-slate-500">
        <UploadCloud class="w-6 h-6" />
      </span>
      <span class="text-sm font-medium text-slate-700">Klik atau seret file ke sini</span>
      <span class="text-xs text-slate-500">Format .xlsx, .xls, atau .csv (maks. 10 MB)</span>
    </button>

    <p v-if="error" class="text-sm font-medium text-red-500">{{ error }}</p>
  </div>
</template>
