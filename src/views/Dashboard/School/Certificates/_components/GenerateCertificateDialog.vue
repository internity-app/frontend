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
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useGenerateCertificateMutation } from '@/hooks/School/Certificates/certificate.mutations';
import { Loader2, FilePlus2, X } from 'lucide-vue-next';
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

const MAX_PLACEMENT_OPTIONS = 1000;

const placementStatus = ref('Completed');

const placementFilters = computed<PlacementFilters>(() => {
  const f: PlacementFilters = { page: 1, per_page: MAX_PLACEMENT_OPTIONS };
  if (placementStatus.value !== ALL_STATUSES) f.status = placementStatus.value;
  return f;
});

const { data: placementsData, isLoading: isLoadingPlacements } = usePlacementsQuery(placementFilters, computed(() => props.open));
const { mutate: generateCertificate, isPending } = useGenerateCertificateMutation();

const placements = computed(() => placementsData.value?.data?.data ?? []);

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    resetForm();
    placementStatus.value = 'Completed';
  }
});

watch(placementStatus, () => {
  resetForm();
});

const onSubmit = handleSubmit((values) => {
  generateCertificate(values, {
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
            <Select
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="(val) => setFieldValue('internship_placement_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue :placeholder="isLoadingPlacements ? t('schoolPlacement.certificates.generate.loadingPlacements') : t('schoolPlacement.certificates.generate.placementPlaceholder')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="pl in placements" :key="pl.id" :value="String(pl.id)">
                  {{ pl.student?.full_name || '-' }} ({{ pl.student?.student_number || '-' }}) - {{ pl.company?.name || t('schoolPlacement.certificates.generate.noCompany') }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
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
