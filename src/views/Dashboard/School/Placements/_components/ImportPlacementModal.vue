<script setup lang="ts">
import { ref, watch } from 'vue';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import ImportFileField from '@/components/ui/ImportFileField.vue';
import { useImportPlacementMutation, useDownloadPlacementImportTemplateMutation } from '@/hooks/School/Placements/placement.mutations';
import { Upload, Download, Loader2, FileSpreadsheet, TriangleAlert } from 'lucide-vue-next';

const props = defineProps<{
  open: boolean;
  schoolId: number;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'imported'): void;
}>();

const selectedFile = ref<File | null>(null);
const fileError = ref<string | null>(null);

const { mutate: importPlacement, isPending } = useImportPlacementMutation();
const { mutate: downloadTemplate, isPending: isDownloading } = useDownloadPlacementImportTemplateMutation();

watch(() => props.open, (isOpen) => {
  if (!isOpen) return;
  selectedFile.value = null;
  fileError.value = null;
});

const handleUpload = () => {
  if (!selectedFile.value) {
    fileError.value = 'Pilih file terlebih dahulu.';
    return;
  }

  importPlacement({ file: selectedFile.value, schoolId: props.schoolId }, {
    onSuccess: () => {
      emit('imported');
      emit('update:open', false);
    }
  });
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md max-h-screen overflow-y-auto">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <FileSpreadsheet class="w-5 h-5 text-teal-internity" />
          Impor Data Penempatan
        </DialogTitle>
        <DialogDescription>
          Unggah file Excel/CSV untuk memplot penempatan PKL secara massal. Proses berjalan di latar belakang dan progresnya dapat dipantau.
        </DialogDescription>
      </DialogHeader>

      <div v-if="!schoolId" class="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        <TriangleAlert class="w-4 h-4 mt-0.5 shrink-0" />
        <p>Akun Anda tidak terhubung dengan sekolah, sehingga impor penempatan tidak dapat dilakukan.</p>
      </div>

      <div class="space-y-4">
        <div class="flex flex-col gap-3 rounded-lg border bg-slate-50 p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p class="text-sm font-semibold text-navy-internity">1. Unduh template</p>
            <p class="text-xs text-slate-500">Isi data siswa dan relasinya sesuai kolom pada template.</p>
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
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" :disabled="isPending" @click="emit('update:open', false)">Batal</Button>
        <Button type="button" variant="navy" :disabled="!selectedFile || !schoolId || isPending" @click="handleUpload">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Upload v-else class="w-4 h-4" />
          Proses Impor
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
