<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import ImportFileField from '@/components/ui/ImportFileField.vue';
import { Download, Upload, Loader2, FileSpreadsheet, TriangleAlert } from 'lucide-vue-next';
import { useImportCompanyMutation, useDownloadCompanyImportTemplateMutation } from '@/hooks/School/Companies/company.mutations';
import { useAuthStore } from '@/stores/auth';
import type { DuplicateStrategy } from '@/types/School/Companies/company';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const DUPLICATE_OPTIONS: Array<{ value: DuplicateStrategy; label: string; description: string }> = [
  { value: 'skip', label: 'Lewati data yang sudah ada', description: 'Perusahaan yang sudah terdaftar tidak diubah.' },
  { value: 'replace', label: 'Perbarui data yang sudah ada', description: 'Data perusahaan yang sama ditimpa dengan isi file.' },
];

const authStore = useAuthStore();
// ImportCompanyRequest mewajibkan school_id; akun sekolah otomatis memakai sekolahnya
const schoolId = computed(() => authStore.user?.school_id ?? null);

const selectedFile = ref<File | null>(null);
const fileError = ref<string | null>(null);
const duplicateStrategy = ref<DuplicateStrategy>('skip');

const { mutate: importCompany, isPending } = useImportCompanyMutation();
const { mutate: downloadTemplate, isPending: isDownloading } = useDownloadCompanyImportTemplateMutation();

watch(() => props.open, (isOpen) => {
  if (!isOpen) return;
  selectedFile.value = null;
  fileError.value = null;
  duplicateStrategy.value = 'skip';
});

const handleImport = () => {
  if (!selectedFile.value) {
    fileError.value = 'Pilih file terlebih dahulu.';
    return;
  }
  if (!schoolId.value) return;

  importCompany(
    { file: selectedFile.value, school_id: schoolId.value, duplicate_strategy: duplicateStrategy.value },
    { onSuccess: () => emit('update:open', false) }
  );
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md max-h-screen overflow-y-auto">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <FileSpreadsheet class="w-5 h-5 text-teal-internity" />
          Impor Data Perusahaan
        </DialogTitle>
        <DialogDescription>
          Unggah file Excel/CSV untuk menambahkan perusahaan secara massal. Proses berjalan di latar belakang dan progresnya dapat dipantau.
        </DialogDescription>
      </DialogHeader>

      <div v-if="!schoolId" class="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        <TriangleAlert class="w-4 h-4 mt-0.5 shrink-0" />
        <p>Akun Anda tidak terhubung dengan sekolah, sehingga impor perusahaan tidak dapat dilakukan.</p>
      </div>

      <div class="space-y-4">
        <div class="flex flex-col gap-3 rounded-lg border bg-slate-50 p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p class="text-sm font-semibold text-navy-internity">1. Unduh template</p>
            <p class="text-xs text-slate-500">Isi data sesuai kolom pada template.</p>
          </div>
          <Button type="button" variant="outline" size="sm" :disabled="isDownloading" @click="downloadTemplate()">
            <Loader2 v-if="isDownloading" class="w-4 h-4 animate-spin" />
            <Download v-else class="w-4 h-4" />
            Unduh Template
          </Button>
        </div>

        <div class="space-y-2">
          <Label>2. Pilih file impor</Label>
          <ImportFileField v-model="selectedFile" v-model:error="fileError" :disabled="isPending || !schoolId" />
        </div>

        <div class="space-y-2">
          <Label>3. Jika perusahaan sudah ada</Label>
          <RadioGroup v-model="duplicateStrategy" class="grid grid-cols-1 gap-2">
            <label
              v-for="option in DUPLICATE_OPTIONS"
              :key="option.value"
              class="flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors"
              :class="duplicateStrategy === option.value ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
            >
              <RadioGroupItem :value="option.value" class="mt-1" />
              <div>
                <p class="text-sm font-bold text-navy-internity">{{ option.label }}</p>
                <p class="text-xs text-slate-500">{{ option.description }}</p>
              </div>
            </label>
          </RadioGroup>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" :disabled="isPending" @click="emit('update:open', false)">Batal</Button>
        <Button type="button" variant="navy" :disabled="!selectedFile || !schoolId || isPending" @click="handleImport">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Upload v-else class="w-4 h-4" />
          Proses Impor
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
