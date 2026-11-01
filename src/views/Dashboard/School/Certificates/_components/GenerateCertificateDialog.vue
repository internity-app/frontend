<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useGenerateCertificateMutation, useBatchGenerateCertificatesMutation } from '@/hooks/School/Certificates/certificate.mutations';
import { useCertificateTemplatesQuery } from '@/hooks/School/CertificateTemplates/certificateTemplate.queries';
import { useAuthStore } from '@/stores/auth';
import { Loader2, FilePlus2, X } from 'lucide-vue-next';
import { getPlacementLocation } from '@/lib/display';
import { PLACEMENT_STATUS_OPTIONS } from '@/types/School/Placements/placement';
import type { PlacementFilters, PlacementStatus } from '@/types/School/Placements/placement';
import type { BatchCertificateResult } from '@/types/School/Certificates/certificate';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'batch-done', result: BatchCertificateResult): void;
}>();

/**
 * Backend menolak penempatan berstatus Cancelled/Dropped, sertifikat yang sudah ada, dan penilaian yang belum lengkap.
 * Satu penempatan memakai `certificates/generate`; lebih dari satu memakai `certificates/batch-generate`.
 */
const { t, te } = useI18n();

const ALL_STATUSES = 'all';

const getStatusLabel = (status: PlacementStatus) => {
  const key = `companyOps.allocations.status.${status}`;
  return te(key) ? t(key) : status;
};

const placementStatus = ref('Active');
const placementSearch = ref('');
const selected = ref<{ id: number; label: string }[]>([]);
const showError = ref(false);

const placementFilters = computed<PlacementFilters>(() => {
  const f: PlacementFilters = { page: 1, per_page: 20, search: placementSearch.value || undefined };
  if (placementStatus.value !== ALL_STATUSES) f.status = placementStatus.value;
  return f;
});

const { data: placementsData, isFetching: isFetchingPlacements } = useAuthStore().hasPermission('placements:read')
  ? usePlacementsQuery(placementFilters, computed(() => props.open))
  : { data: ref(undefined), isFetching: ref(false) };
const { mutate: generateCertificate, isPending: isGenerating } = useGenerateCertificateMutation();
const { mutate: batchGenerate, isPending: isBatchGenerating } = useBatchGenerateCertificatesMutation();
const isPending = computed(() => isGenerating.value || isBatchGenerating.value);

const USE_ACTIVE_TEMPLATE = 'active';
const templateChoice = ref(USE_ACTIVE_TEMPLATE);
const canReadTemplates = computed(() => useAuthStore().hasPermission('certificate-templates:read'));
const templateFilters = computed(() => ({ per_page: 100 }));
const { data: templatesData } = canReadTemplates.value
  ? useCertificateTemplatesQuery(templateFilters, computed(() => props.open))
  : { data: ref(undefined) };
const templates = computed(() => templatesData.value?.data?.data ?? []);

const placementOptions = computed(() => (placementsData.value?.data?.data ?? [])
  .filter((pl) => !selected.value.some((item) => item.id === pl.id))
  .map((pl) => ({
    value: pl.id,
    label: `${pl.student?.full_name || '-'} (${pl.student?.student_number || '-'}) - ${getPlacementLocation(pl).title}`
  })));

const addPlacement = (value: string | number | null) => {
  if (value === null) return;
  const option = placementOptions.value.find((item) => item.value === Number(value));
  if (option) selected.value = [...selected.value, { id: Number(value), label: option.label }];
  showError.value = false;
};

const removePlacement = (id: number) => {
  selected.value = selected.value.filter((item) => item.id !== id);
};

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    selected.value = [];
    showError.value = false;
    templateChoice.value = USE_ACTIVE_TEMPLATE;
    placementStatus.value = 'Active';
    placementSearch.value = '';
  }
});

const onSubmit = () => {
  if (selected.value.length === 0) {
    showError.value = true;
    return;
  }
  const certificateTemplateId = templateChoice.value !== USE_ACTIVE_TEMPLATE ? Number(templateChoice.value) : undefined;
  if (selected.value.length === 1) {
    generateCertificate({
      internship_placement_id: selected.value[0].id,
      ...(certificateTemplateId && { certificate_template_id: certificateTemplateId })
    }, {
      onSuccess: () => emit('update:open', false)
    });
    return;
  }
  batchGenerate({
    internship_placement_ids: selected.value.map((item) => item.id),
    ...(certificateTemplateId && { certificate_template_id: certificateTemplateId })
  }, {
    onSuccess: (res) => {
      emit('update:open', false);
      emit('batch-done', res.data);
    }
  });
};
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

        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.certificates.generate.field') }}</Label>
          <AsyncSelect
            v-model:search="placementSearch"
            :model-value="null"
            :options="placementOptions"
            :loading="isFetchingPlacements"
            :placeholder="t('schoolPlacement.certificates.generate.placementPlaceholder')"
            @update:model-value="addPlacement"
          />
          <ul v-if="selected.length > 0" class="space-y-1">
            <li v-for="item in selected" :key="item.id" class="flex items-center justify-between gap-2 rounded border px-2 py-1 text-sm">
              <span>{{ item.label }}</span>
              <Button type="button" variant="outline" size="icon" :title="t('schoolPlacement.certificates.generate.remove')" @click="removePlacement(item.id)">
                <X class="w-4 h-4" />
              </Button>
            </li>
          </ul>
          <p v-if="showError" class="text-xs font-medium text-red-500">{{ t('schoolPlacement.certificates.generate.validation.placementRequired') }}</p>
        </div>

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

        <p class="text-xs text-slate-500">{{ t('schoolPlacement.certificates.generate.numberingHint') }}</p>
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
