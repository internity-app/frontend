<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import ImportTemplateMenu from '@/components/shared/ImportTemplateMenu.vue';
import { useAuthStore } from '@/lib/stores/auth';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import ImportFileField from '@/components/shared/ImportFileField.vue';
import ImportPasswordField from '@/components/shared/ImportPasswordField.vue';
import ImportProgressPanel from '@/views/Dashboard/School/Imports/_components/ImportProgressPanel.vue';
import { useImportSupervisorMutation, useDownloadSupervisorImportTemplateMutation } from '@/hooks/School/Supervisors/supervisor.mutations';
import { Upload, Loader2, FileSpreadsheet, X } from '@lucide/vue';
import type { DuplicateStrategy } from '@/types/School/Companies/company';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();
const canDownloadTemplate = useAuthStore().hasPermission('school-users:read');

const DUPLICATE_OPTIONS = computed<Array<{ value: DuplicateStrategy; label: string; description: string }>>(() => [
  {
    value: 'skip',
    label: t('schoolPeople.supervisors.import.duplicate.skip.label'),
    description: t('schoolPeople.supervisors.import.duplicate.skip.description')
  },
  {
    value: 'replace',
    label: t('schoolPeople.supervisors.import.duplicate.replace.label'),
    description: t('schoolPeople.supervisors.import.duplicate.replace.description')
  },
]);

const selectedFile = ref<File | null>(null);
const fileError = ref<string | null>(null);
const batchId = ref<number | null>(null);
const duplicateStrategy = ref<DuplicateStrategy>('skip');

const { mutate: importSupervisors, isPending } = useImportSupervisorMutation();
const { mutate: downloadTemplate, isPending: isDownloading } = useDownloadSupervisorImportTemplateMutation();

const schema = computed(() => z.object({
  initial_password: z.string({ required_error: t('ui.importPassword.validation.required') })
    .min(1, t('ui.importPassword.validation.required'))
    .min(8, t('ui.importPassword.validation.min'))
    .max(72, t('ui.importPassword.validation.max')),
}));

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
  initialValues: { initial_password: '' },
});

const handleReset = () => {
  selectedFile.value = null;
  fileError.value = null;
  duplicateStrategy.value = 'skip';
  batchId.value = null;
  resetForm();
};

watch(() => props.open, (isOpen) => {
  if (isOpen) handleReset();
});

const submitImport = handleSubmit((formValues) => {
  if (!selectedFile.value) return;

  importSupervisors(
    { file: selectedFile.value, duplicate_strategy: duplicateStrategy.value, initial_password: formValues.initial_password },
    {
      onSuccess: (res) => {
        if (res.data?.id) batchId.value = res.data.id;
        else emit('update:open', false);
      },
    }
  );
});

const handleImport = () => {
  if (!selectedFile.value) {
    fileError.value = t('ui.importFile.required');
    return;
  }
  submitImport();
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <FileSpreadsheet class="w-5 h-5 text-teal-internity" />
          {{ t('schoolPeople.supervisors.import.title') }}
        </DialogTitle>
        <DialogDescription>
          {{ t('schoolPeople.supervisors.import.description') }}
        </DialogDescription>
      </DialogHeader>

      <ImportProgressPanel
        v-if="batchId"
        :batch-id="batchId"
        :title="t('schoolPeople.supervisors.import.title')"
        uploader-endpoint
        @reset="handleReset"
        @close="emit('update:open', false)"
      />

      <div v-else class="space-y-4">
        <div class="flex flex-col gap-3 rounded-lg border bg-slate-50 p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p class="text-sm font-semibold text-navy-internity">{{ t('schoolPeople.supervisors.import.step1') }}</p>
            <p class="text-xs text-slate-500">{{ t('schoolPeople.supervisors.import.step1Hint') }}</p>
          </div>
          <ImportTemplateMenu v-if="canDownloadTemplate" :label="t('schoolPeople.supervisors.import.downloadTemplate')" :loading="isDownloading" @select="downloadTemplate" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.supervisors.import.step2') }}</Label>
          <ImportFileField v-model="selectedFile" v-model:error="fileError" :disabled="isPending" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.supervisors.import.step3') }}</Label>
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

        <ImportPasswordField v-model="values.initial_password" :disabled="isPending" />
      </div>

      <DialogFooter v-if="!batchId">
        <Button type="button" variant="outline" :disabled="isPending" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('schoolPeople.shared.cancel') }}
        </Button>
        <Button type="button" variant="navy" :disabled="!selectedFile || isPending" @click="handleImport">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Upload v-else class="w-4 h-4" />
          {{ t('schoolPeople.supervisors.import.process') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
