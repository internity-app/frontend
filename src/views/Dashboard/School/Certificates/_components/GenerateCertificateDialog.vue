<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import { useI18n } from 'vue-i18n';
import * as z from 'zod';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useGenerateCertificateMutation } from '@/hooks/School/Certificates/certificate.mutations';
import { useCertificateTemplatesQuery } from '@/hooks/School/CertificateTemplates/certificateTemplate.queries';
import { useAuthStore } from '@/stores/auth';
import { Loader2, FilePlus2, X } from 'lucide-vue-next';
import { getPlacementLocation } from '@/lib/placement';
import { PLACEMENT_STATUS_OPTIONS } from '@/types/School/Placements/placement';
import type { PlacementFilters, PlacementStatus } from '@/types/School/Placements/placement';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

/**
 * Backend menolak penempatan berstatus Cancelled/Dropped, sertifikat yang sudah ada, dan penilaian yang belum lengkap.
 */
const { t, te } = useI18n();

const ALL_STATUSES = 'all';

const getStatusLabel = (status: PlacementStatus) => {
  const key = `companyOps.allocations.status.${status}`;
  return te(key) ? t(key) : status;
};

const schema = computed(() => toTypedSchema(z.object({
  internship_placement_id: z
    .number({
      required_error: t('schoolPlacement.certificates.generate.validation.placementRequired'),
      invalid_type_error: t('schoolPlacement.certificates.generate.validation.placementRequired')
    })
    .int()
    .min(1, t('schoolPlacement.certificates.generate.validation.placementRequired'))
})));

const { handleSubmit, setFieldValue, resetForm } = useForm({
  validationSchema: schema
});

const placementStatus = ref('Active');
const placementSearch = ref('');

const placementFilters = computed<PlacementFilters>(() => {
  const f: PlacementFilters = { page: 1, per_page: 20, search: placementSearch.value || undefined };
  if (placementStatus.value !== ALL_STATUSES) f.status = placementStatus.value;
  return f;
});

const { data: placementsData, isFetching: isFetchingPlacements } = usePlacementsQuery(placementFilters, computed(() => props.open));
const { mutate: generateCertificate, isPending } = useGenerateCertificateMutation();

const USE_ACTIVE_TEMPLATE = 'active';
const templateChoice = ref(USE_ACTIVE_TEMPLATE);
const canReadTemplates = computed(() => useAuthStore().hasPermission('certificate-templates:read'));
const templateFilters = computed(() => ({ per_page: 100 }));
const { data: templatesData } = canReadTemplates.value
  ? useCertificateTemplatesQuery(templateFilters, computed(() => props.open))
  : { data: ref(undefined) };
const templates = computed(() => templatesData.value?.data?.data ?? []);

const placementOptions = computed(() => (placementsData.value?.data?.data ?? []).map((pl) => ({
  value: pl.id,
  label: `${pl.student?.full_name || '-'} (${pl.student?.student_number || '-'}) - ${getPlacementLocation(pl).title}`
})));

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    resetForm();
    templateChoice.value = USE_ACTIVE_TEMPLATE;
    placementStatus.value = 'Active';
    placementSearch.value = '';
  }
});

watch(placementStatus, () => {
  resetForm();
});

const onSubmit = handleSubmit((values) => {
  generateCertificate({
    ...values,
    ...(templateChoice.value !== USE_ACTIVE_TEMPLATE && { certificate_template_id: Number(templateChoice.value) })
  }, {
    onSuccess: () => emit('update:open', false)
  });
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>{{ t('schoolPlacement.certificates.generate.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('schoolPlacement.certificates.generate.description') }}
        </DialogDescription>
      </DialogHeader>

      <form id="generate-certificate-form" class="space-y-4" @submit.prevent="onSubmit">
        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.certificates.generate.statusLabel') }}</Label>
          <Select v-model="placementStatus">
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPlacement.certificates.generate.statusPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem :value="ALL_STATUSES">{{ t('schoolPlacement.placements.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in PLACEMENT_STATUS_OPTIONS" :key="st" :value="st">
                {{ getStatusLabel(st) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <FormField v-slot="{ componentField }" name="internship_placement_id">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.certificates.generate.field') }}</FormLabel>
            <FormControl>
              <AsyncSelect
                v-model:search="placementSearch"
                :model-value="componentField.modelValue ?? null"
                :options="placementOptions"
                :loading="isFetchingPlacements"
                :placeholder="t('schoolPlacement.certificates.generate.placementPlaceholder')"
                @update:model-value="(val) => setFieldValue('internship_placement_id', val === null ? undefined : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <div v-if="canReadTemplates" class="space-y-2">
          <Label>{{ t('schoolPlacement.certificates.generate.template') }}</Label>
          <Select v-model="templateChoice">
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem :value="USE_ACTIVE_TEMPLATE">{{ t('schoolPlacement.certificates.generate.useActiveTemplate') }}</SelectItem>
              <SelectItem v-for="tpl in templates" :key="tpl.id" :value="String(tpl.id)">{{ tpl.title }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('schoolPlacement.certificates.generate.cancel') }}
        </Button>
        <Button type="submit" form="generate-certificate-form" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <FilePlus2 v-else class="w-4 h-4" />
          {{ t('schoolPlacement.certificates.generate.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
