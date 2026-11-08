<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import FileAttachmentPicker from '@/components/ui/FileAttachmentPicker.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAllocationsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { useUploadCompanyCertificateMutation } from '@/hooks/Company/Certificates/certificate.mutations';
import { useAuthStore } from '@/stores/auth';
import { Award, Loader2, Upload, X } from '@lucide/vue';
import { COMPANY_CERTIFICATE_MAX_SIZE } from '@/types/Company/Certificates/certificate';
import type { AllocationFilters } from '@/types/Company/Allocations/allocation';

const { t } = useI18n();
const router = useRouter();

const schema = computed(() => z.object({
  internship_placement_id: z
    .number({ required_error: t('companyAdmin.certificates.upload.validation.studentRequired'), invalid_type_error: t('companyAdmin.certificates.upload.validation.studentRequired') })
    .int()
    .min(1, t('companyAdmin.certificates.upload.validation.studentRequired')),
  certificate_number: z
    .string({ required_error: t('companyAdmin.certificates.upload.validation.numberRequired') })
    .trim()
    .min(1, t('companyAdmin.certificates.upload.validation.numberRequired'))
    .max(100, t('companyAdmin.certificates.upload.validation.numberMax')),
  certificate_file: z
    .instanceof(File, { message: t('companyAdmin.certificates.upload.validation.fileRequired') })
    .refine((file) => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'), t('companyAdmin.certificates.upload.validation.fileMustBePdf'))
    .refine((file) => file.size <= COMPANY_CERTIFICATE_MAX_SIZE, t('companyAdmin.certificates.upload.validation.fileTooLarge')),
}));

const { handleSubmit, values, setFieldValue, setValues } = useForm({
  validationSchema: schema
});

const search = ref('');
const placementFilters = computed<AllocationFilters>(() => ({ page: 1, per_page: 20, search: search.value.trim() || undefined }));

const { data: allocationsData, isFetching: isFetchingPlacements } = useAuthStore().hasPermission('mentor-allocations:read')
  ? useAllocationsQuery(placementFilters)
  : { data: ref(undefined), isFetching: ref(false) };
const { mutate: uploadCertificate, isPending } = useUploadCompanyCertificateMutation();

const placementOptions = computed(() =>
  (allocationsData.value?.data?.data ?? [])
    .filter((pl) => pl.status !== 'Cancelled' && pl.status !== 'Dropped')
    .map((pl) => ({
      value: pl.id,
      label: `${pl.student?.full_name || '-'} - ${pl.company_branch?.name || t('companyAdmin.certificates.upload.mainBranch')}`
    }))
);

const onFilePicked = (files: File[]) => {
  setFieldValue('certificate_file', files[0]);
};

const goToList = () => router.push({ name: 'company.certificates' });

const onSubmit = handleSubmit((values) => {
  uploadCertificate(values, { onSuccess: goToList });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyAdmin.certificates.upload.title')"
      :subtitle="t('companyAdmin.certificates.upload.description')"
      backUrl="/dashboard/company/certificates"
      :icon="Award"
    />

    <form class="bg-white rounded-md border shadow-sm p-6 space-y-6" @submit.prevent="onSubmit">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="internship_placement_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('companyAdmin.certificates.upload.placementLabel') }}</FormLabel>
            <FormControl>
              <AsyncSelect
                v-model:search="search"
                :model-value="componentField.modelValue ?? null"
                :options="placementOptions"
                :loading="isFetchingPlacements"
                :placeholder="t('companyAdmin.certificates.upload.selectStudent')"
                @update:model-value="(val) => setValues({ internship_placement_id: val === null ? undefined : Number(val) })"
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
            <FileAttachmentPicker
              :model-value="values.certificate_file ? [values.certificate_file] : []"
              accept="application/pdf,.pdf"
              :hint="t('companyAdmin.certificates.upload.fileHint')"
              :max-files="1"
              :disabled="isPending"
              @update:model-value="onFilePicked"
            />
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="goToList">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Upload v-else class="w-4 h-4" />
          {{ t('companyAdmin.certificates.upload.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
