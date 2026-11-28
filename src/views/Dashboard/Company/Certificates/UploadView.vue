<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import FileAttachmentPicker from '@/components/shared/FileAttachmentPicker.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAllocationsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { useUploadCompanyCertificateMutation } from '@/hooks/Company/Certificates/certificate.mutations';
import { getPlacementStatusLabel } from '@/lib/display';
import { useAuthStore } from '@/lib/stores/auth';
import { Award, Loader2, Upload, X } from '@lucide/vue';
import { COMPANY_CERTIFICATE_MAX_SIZE } from '@/types/Company/Certificates/certificate';
import type { AllocationFilters } from '@/types/Company/Allocations/allocation';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const ELIGIBLE_STATUSES = ['Active', 'Completed'] as const;
const placementStatus = ref<(typeof ELIGIBLE_STATUSES)[number]>('Active');

const schema = computed(() => z.object({
  internship_placement_id: z
    .number({ error: t('companyAdmin.certificates.upload.validation.studentRequired') })
    .int()
    .min(1, t('companyAdmin.certificates.upload.validation.studentRequired')),
  certificate_number: z
    .string({ error: t('companyAdmin.certificates.upload.validation.numberRequired') })
    .trim()
    .min(1, t('companyAdmin.certificates.upload.validation.numberRequired'))
    .max(100, t('companyAdmin.certificates.upload.validation.numberMax')),
  certificate_file: z
    .instanceof(File, { message: t('companyAdmin.certificates.upload.validation.fileRequired') })
    .refine((file) => file.type === 'application/pdf', t('companyAdmin.certificates.upload.validation.fileMustBePdf'))
    .refine((file) => file.size <= COMPANY_CERTIFICATE_MAX_SIZE, t('companyAdmin.certificates.upload.validation.fileTooLarge')),
}));

const { handleSubmit, values, setValues } = useZodForm({
  schema,
  initialValues: {
    certificate_number: '',
  },
});

const search = ref('');
const placementFilters = computed<AllocationFilters>(() => ({
  page: 1,
  per_page: 20,
  status: placementStatus.value,
  search: search.value.trim() || undefined,
}));

const canReadAllocations = computed(() => authStore.hasPermission('mentor-allocations:read'));
const { data: allocationsData, isFetching: isFetchingPlacements } = useAllocationsQuery(placementFilters, canReadAllocations);
const { mutate: uploadCertificate, isPending } = useUploadCompanyCertificateMutation();

const handlePlacementStatusChange = (value: unknown) => {
  placementStatus.value = value === 'Completed' ? 'Completed' : 'Active';
  setValues({ internship_placement_id: undefined });
};

const placementOptions = computed(() =>
  (allocationsData.value?.data?.data ?? [])
    .map((pl) => ({
      value: pl.id,
      label: t('companyAdmin.certificates.upload.placementOption', {
        student: pl.student?.full_name || '-',
        branch: pl.company_branch?.name || t('companyAdmin.certificates.upload.mainBranch'),
      }),
    }))
);

const onFilePicked = (files: File[]) => {
  setValues({ certificate_file: files[0] });
};

const goToList = () => router.push({ name: 'company.certificates' });

const onSubmit = handleSubmit((formValues) => {
  uploadCertificate(formValues, { onSuccess: goToList });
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
        <div class="grid grid-cols-1 gap-6 md:col-span-2 md:grid-cols-3">
          <div class="space-y-2">
            <Label>{{ t('companyAdmin.certificates.upload.placementStatus') }}</Label>
            <Select :model-value="placementStatus" @update:model-value="handlePlacementStatusChange">
              <SelectTrigger class="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="st in ELIGIBLE_STATUSES" :key="st" :value="st">
                  {{ getPlacementStatusLabel(st) }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2 md:col-span-2">
            <Label>{{ t('companyAdmin.certificates.upload.placementLabel') }}</Label>
            <AsyncSelect
              v-model:search="search"
              :model-value="values.internship_placement_id ?? null"
              :options="placementOptions"
              :loading="isFetchingPlacements"
              :placeholder="t('companyAdmin.certificates.upload.selectStudent')"
              @update:model-value="(val) => setValues({ internship_placement_id: val === null ? undefined : Number(val) })"
            />
          </div>
        </div>

        <div class="space-y-2">
          <Label>{{ t('companyAdmin.certificates.upload.numberLabel') }}</Label>
          <Input v-model="values.certificate_number" :placeholder="t('companyAdmin.certificates.upload.numberPlaceholder')" />
          <p class="text-xs text-slate-500">{{ t('companyAdmin.certificates.upload.numberHint') }}</p>
        </div>

        <div class="space-y-2">
          <Label>{{ t('companyAdmin.certificates.upload.fileLabel') }}</Label>
          <FileAttachmentPicker
            :model-value="values.certificate_file ? [values.certificate_file] : []"
            accept="application/pdf,.pdf"
            :hint="t('companyAdmin.certificates.upload.fileHint')"
            :max-files="1"
            :disabled="isPending"
            @update:model-value="onFilePicked"
          />
        </div>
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
