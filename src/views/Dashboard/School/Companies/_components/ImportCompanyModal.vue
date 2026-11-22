<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import ImportTemplateMenu from '@/components/shared/ImportTemplateMenu.vue';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import ImportFileField from '@/components/shared/ImportFileField.vue';
import ImportProgressPanel from '@/views/Dashboard/School/Imports/_components/ImportProgressPanel.vue';
import { Upload, Loader2, FileSpreadsheet, X, Info } from '@lucide/vue';
import { useImportCompanyMutation, useDownloadCompanyImportTemplateMutation } from '@/hooks/School/Companies/company.mutations';
import { useAuthStore } from '@/lib/stores/auth';
import type { DuplicateStrategy } from '@/types/School/Companies/company';
import type { ImportBatch } from '@/types/School/Imports/importBatch';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();
const authStore = useAuthStore();
const canMapCategories = authStore.hasPermission('categories:update');
const canDownloadTemplate = authStore.hasPermission('companies:read');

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

const handleCompleted = (batch: ImportBatch | null) => {
  finishedBatch.value = batch;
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
    <DialogContent class="sm:max-w-lg">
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

      <div v-if="batchId && canMapCategories && hasImportedCompanies" class="flex items-start gap-3 rounded-lg border border-teal-internity/20 bg-teal-internity/5 p-4">
        <Info class="w-4 h-4 mt-0.5 shrink-0 text-teal-internity" />
        <p class="text-xs leading-relaxed text-navy-internity">
          {{ t('schoolPlacement.companies.import.mapCategoriesNote') }}
          <RouterLink :to="{ name: 'school.categories.map-companies' }" class="font-semibold text-teal-internity hover:underline" @click="emit('update:open', false)">
            {{ t('schoolPlacement.companies.import.mapCategories') }}
          </RouterLink>
        </p>
      </div>

      <div v-if="!batchId" class="space-y-4">
        <div class="flex flex-col gap-3 rounded-lg border bg-slate-50 p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p class="text-sm font-semibold text-navy-internity">{{ t('schoolPlacement.companies.import.step1') }}</p>
            <p class="text-xs text-slate-500">{{ t('schoolPlacement.companies.import.step1Hint') }}</p>
          </div>
          <ImportTemplateMenu v-if="canDownloadTemplate" :label="t('schoolPlacement.companies.import.downloadTemplate')" :loading="isDownloading" @select="downloadTemplate" />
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
        <Button type="button" variant="navy" :disabled="!selectedFile || isPending" @click="handleImport">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Upload v-else class="w-4 h-4" />
          {{ t('schoolPlacement.companies.import.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
