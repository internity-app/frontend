<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
import FileAttachmentPicker from '@/components/shared/FileAttachmentPicker.vue';
import { useApproveMouMutation } from '@/hooks/School/Mous/mou.mutations';
import type { Mou } from '@/types/School/Mous/mou';
import { AlertTriangle, Check, Loader2, X } from '@lucide/vue';

const MAX_FILE_SIZE = 20480 * 1024;

const props = defineProps<{
  open: boolean;
  mou: Mou;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const hasExistingPdf = computed(() => Boolean(props.mou.pdf_file?.file_path || props.mou.pdf_file_id));

const schema = computed(() => z.object({
  mou_file: z
    .instanceof(File)
    .refine((file) => /\.pdf$/i.test(file.name), t('schoolMous.validation.fileInvalidFormat'))
    .refine((file) => file.size <= MAX_FILE_SIZE, t('schoolMous.validation.fileTooLarge'))
    .optional(),
}).refine((data) => hasExistingPdf.value || Boolean(data.mou_file), {
  message: t('schoolMous.validation.fileRequired'),
  path: ['mou_file'],
}));

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
  initialValues: {
    mou_file: undefined,
  },
});

watch(() => props.open, (open) => {
  if (open) resetForm({ values: { mou_file: undefined } });
});

const onFilePicked = (files: File[]) => {
  values.mou_file = files[0];
};

const { mutate: approveMou, isPending } = useApproveMouMutation();

const onSubmit = handleSubmit((formValues) => {
  approveMou({
    id: props.mou.id,
    payload: formValues.mou_file ? { mou_file: formValues.mou_file } : undefined,
  }, {
    onSuccess: () => emit('update:open', false),
  });
});
</script>

<template>
  <Dialog :open="open" @update:open="(value) => emit('update:open', value)">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{{ t('schoolMous.approve.title') }}</DialogTitle>
        <DialogDescription>{{ t('schoolMous.approve.description') }}</DialogDescription>
      </DialogHeader>

      <form id="approve-mou-form" class="space-y-4" @submit.prevent="onSubmit">
        <div
          v-if="hasExistingPdf"
          class="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-sm"
        >
          <p class="text-xs font-medium text-slate-500">{{ t('schoolMous.approve.currentFile') }}</p>
          <FileAttachmentLink
            v-if="mou.pdf_file?.file_path"
            :file="mou.pdf_file"
            :label="mou.pdf_file.file_name || t('schoolMous.detail.pdfAvailable')"
          />
          <span v-else class="text-slate-700">{{ t('schoolMous.detail.pdfAvailable') }}</span>
        </div>

        <div
          v-else
          class="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
        >
          <AlertTriangle class="mt-0.5 size-4 shrink-0 text-amber-600" />
          <p>{{ t('schoolMous.approve.noFileWarning') }}</p>
        </div>

        <div class="space-y-2">
          <Label>{{ hasExistingPdf ? t('schoolMous.approve.fileLabelOptional') : t('schoolMous.approve.fileLabel') }}</Label>
          <FileAttachmentPicker
            :model-value="values.mou_file ? [values.mou_file] : []"
            accept=".pdf"
            :hint="hasExistingPdf ? t('schoolMous.approve.fileHintOptional') : t('schoolMous.approve.fileHintRequired')"
            :max-files="1"
            :disabled="isPending"
            @update:model-value="onFilePicked"
          />
        </div>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" :disabled="isPending" @click="emit('update:open', false)">
          <X class="size-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="approve-mou-form" variant="teal" :disabled="isPending">
          <Loader2 v-if="isPending" class="size-4 animate-spin" />
          <Check v-else class="size-4" />
          {{ t('schoolMous.approve.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
