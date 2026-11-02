<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import ImportFileField from '@/components/ui/ImportFileField.vue';
import ImportProgressPanel from '@/views/Dashboard/School/Imports/_components/ImportProgressPanel.vue';
import { Download, Upload, Loader2, FileSpreadsheet, X, Tags } from 'lucide-vue-next';
import { useImportCompanyMutation, useDownloadCompanyImportTemplateMutation } from '@/hooks/School/Companies/company.mutations';
import { useAuthStore } from '@/stores/auth';
import type { DuplicateStrategy } from '@/types/School/Companies/company';
import type { ImportBatch } from '@/types/School/Imports/importBatch';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();
const router = useRouter();
const canMapCategories = useAuthStore().hasPermission('categories:update');

const DUPLICATE_OPTIONS = computed<Array<{ value: DuplicateStrategy; label: string; description: string }>>(() => [
  {
    value: 'skip',
    label: t('schoolPlacement.companies.import.duplicate.skip.label'),
    description: t('schoolPlacement.companies.import.duplicate.skip.description')
  },
  {
    value: 'replace',
    label: t('schoolPlacement.companies.import.duplicate.replace.label'),
    description: t('schoolPlacement.companies.import.duplicate.replace.description')
  },
]);

const selectedFile = ref<File | null>(null);
const fileError = ref<string | null>(null);
const batchId = ref<number | null>(null);
const duplicateStrategy = ref<DuplicateStrategy>('skip');
const finishedBatch = ref<ImportBatch | null>(null);

const hasImportedCompanies = computed(() => finishedBatch.value?.status === 'completed' && finishedBatch.value.success_count > 0);

const { mutate: importCompany, isPending } = useImportCompanyMutation();
const { mutate: downloadTemplate, isPending: isDownloading } = useDownloadCompanyImportTemplateMutation();

watch(() => props.open, (isOpen) => {
  if (!isOpen) return;
  selectedFile.value = null;
  fileError.value = null;
  duplicateStrategy.value = 'skip';
  batchId.value = null;
  finishedBatch.value = null;
});

const handleReset = () => {
  selectedFile.value = null;
  fileError.value = null;
  duplicateStrategy.value = 'skip';
  batchId.value = null;
  finishedBatch.value = null;
};

const goToCategoryMapping = () => {
  emit('update:open', false);
  router.push({ name: 'school.categories.map-companies' });
};

/** Impor tanpa baris gagal langsung diarahkan ke pemetaan kategori; bila ada yang gagal, hasilnya tetap tampil dan tombol pemetaan tersedia. */
const handleCompleted = (batch: ImportBatch | null) => {
  finishedBatch.value = batch;
  if (canMapCategories && batch?.status === 'completed' && batch.success_count > 0 && batch.failed_count === 0) {
    goToCategoryMapping();
  }
};

const handleImport = () => {
  if (!selectedFile.value) {
    fileError.value = t('ui.importFile.required');
    return;
  }

  importCompany(
    { file: selectedFile.value, duplicate_strategy: duplicateStrategy.value },
    {
      onSuccess: (res) => {
        if (res.data?.id) batchId.value = res.data.id;
        else emit('update:open', false);
      },
    }
  );
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <FileSpreadsheet class="w-5 h-5 text-teal-internity" />
          {{ t('schoolPlacement.companies.import.title') }}
        </DialogTitle>
        <DialogDescription>
          {{ t('schoolPlacement.companies.import.description') }}
        </DialogDescription>
      </DialogHeader>

      <ImportProgressPanel
        v-if="batchId"
        :batch-id="batchId"
        :title="t('schoolPlacement.companies.import.title')"
        @completed="handleCompleted"
        @reset="handleReset"
        @close="emit('update:open', false)"
      />

      <Button v-if="batchId && canMapCategories && hasImportedCompanies" type="button" variant="teal" class="w-full" @click="goToCategoryMapping">
        <Tags class="w-4 h-4" />
        {{ t('schoolPlacement.companies.import.mapCategories') }}
      </Button>

      <div v-else class="space-y-4">
        <div class="flex flex-col gap-3 rounded-lg border bg-slate-50 p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p class="text-sm font-semibold text-navy-internity">{{ t('schoolPlacement.companies.import.step1') }}</p>
            <p class="text-xs text-slate-500">{{ t('schoolPlacement.companies.import.step1Hint') }}</p>
          </div>
          <Button type="button" variant="outline" size="sm" :disabled="isDownloading" @click="downloadTemplate()">
            <Loader2 v-if="isDownloading" class="w-4 h-4 animate-spin" />
            <Download v-else class="w-4 h-4" />
            {{ t('schoolPlacement.companies.import.downloadTemplate') }}
          </Button>
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.companies.import.step2') }}</Label>
          <ImportFileField v-model="selectedFile" v-model:error="fileError" :disabled="isPending" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.companies.import.step3') }}</Label>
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

      <DialogFooter v-if="!batchId">
        <Button type="button" variant="outline" :disabled="isPending" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('schoolPlacement.companies.import.cancel') }}
        </Button>
        <Button type="button" variant="gradientNavy" :disabled="!selectedFile || isPending" @click="handleImport">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Upload v-else class="w-4 h-4" />
          {{ t('schoolPlacement.companies.import.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
