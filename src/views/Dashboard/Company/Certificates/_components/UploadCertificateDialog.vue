<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useI18n } from 'vue-i18n';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAllocationsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { useAuthStore } from '@/stores/auth';
import { useUploadCompanyCertificateMutation } from '@/hooks/Company/Certificates/certificate.mutations';
import { Loader2, Upload, X } from 'lucide-vue-next';
import { COMPANY_CERTIFICATE_MAX_SIZE } from '@/types/Company/Certificates/certificate';
import type { AllocationFilters } from '@/types/Company/Allocations/allocation';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const schema = computed(() => toTypedSchema(z.object({
  internship_placement_id: z
    .number({ required_error: t('companyAdmin.certificates.upload.validation.studentRequired'), invalid_type_error: t('companyAdmin.certificates.upload.validation.studentRequired') })
    .int()
    .min(1, t('companyAdmin.certificates.upload.validation.studentRequired')),
  certificate_file: z
    .instanceof(File, { message: t('companyAdmin.certificates.upload.validation.fileRequired') })
    .refine((file) => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'), t('companyAdmin.certificates.upload.validation.fileMustBePdf'))
    .refine((file) => file.size <= COMPANY_CERTIFICATE_MAX_SIZE, t('companyAdmin.certificates.upload.validation.fileTooLarge')),
  certificate_number: z
    .string({ required_error: t('companyAdmin.certificates.upload.validation.numberRequired') })
    .trim()
    .min(1, t('companyAdmin.certificates.upload.validation.numberRequired'))
    .max(100, t('companyAdmin.certificates.upload.validation.numberMax')),
})));

const { handleSubmit, setFieldValue, resetForm } = useForm({
  validationSchema: schema
});

const search = ref('');

const placementFilters = computed<AllocationFilters>(() => ({ page: 1, per_page: 20, search: search.value.trim() || undefined }));

const isOpen = computed(() => props.open);
const { data: allocationsData, isFetching: isFetchingPlacements } = useAuthStore().hasPermission('mentor-allocations:read') ? useAllocationsQuery(placementFilters, isOpen) : { data: ref(undefined), isFetching: ref(false) };
const { mutate: uploadCertificate, isPending } = useUploadCompanyCertificateMutation();

const placementOptions = computed(() =>
  (allocationsData.value?.data?.data ?? [])
    .filter((pl) => pl.status !== 'Cancelled' && pl.status !== 'Dropped')
    .map((pl) => ({
      value: pl.id,
      label: `${pl.student?.full_name || '-'} - ${pl.company_branch?.name || t('companyAdmin.certificates.upload.mainBranch')}`
    }))
);

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    resetForm();
    search.value = '';
  }
});

const onFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  setFieldValue('certificate_file', file as File);
};

const onSubmit = handleSubmit((values) => {
  uploadCertificate(values, {
    onSuccess: () => emit('update:open', false)
  });
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>{{ t('companyAdmin.certificates.upload.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('companyAdmin.certificates.upload.description') }}
        </DialogDescription>
      </DialogHeader>

      <form id="upload-company-certificate-form" class="space-y-4" @submit.prevent="onSubmit">
        <FormField v-slot="{ componentField }" name="internship_placement_id">
          <FormItem>
            <FormLabel>{{ t('companyAdmin.certificates.upload.placementLabel') }}</FormLabel>
            <FormControl>
              <AsyncSelect
                v-model:search="search"
                :model-value="componentField.modelValue ?? null"
                :options="placementOptions"
                :loading="isFetchingPlacements"
                :placeholder="t('companyAdmin.certificates.upload.selectStudent')"
                @update:model-value="(val) => setFieldValue('internship_placement_id', val === null ? undefined : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="certificate_number">
          <FormItem>
            <FormLabel>{{ t('companyAdmin.certificates.upload.numberLabel') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('companyAdmin.certificates.upload.numberPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormDescription>{{ t('companyAdmin.certificates.upload.numberHint') }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="certificate_file">
          <FormItem>
            <FormLabel>{{ t('companyAdmin.certificates.upload.fileLabel') }}</FormLabel>
            <FormControl>
              <Input type="file" accept="application/pdf,.pdf" class="w-full" @change="onFileChange" />
            </FormControl>
            <FormDescription>{{ t('companyAdmin.certificates.upload.fileHint') }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="upload-company-certificate-form" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Upload v-else class="w-4 h-4" />
          {{ t('companyAdmin.certificates.upload.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
