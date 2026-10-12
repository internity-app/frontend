<script setup lang="ts">
import { watch, computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useDebounce } from '@vueuse/core';
import { confirmDialog } from '@/lib/confirm';
import { useForm, useFieldArray } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import ScoreFields, { type ScoreFieldMeta } from './_components/ScoreFields.vue';
import { useSubmitCompanyAssessmentMutation } from '@/hooks/Company/Assessments/assessment.mutations';
import {
  useCompanyAssessmentsQuery,
  useCompanyAssessmentFilterOptionsQuery,
  useCompanyAssessmentTemplateQuery,
} from '@/hooks/Company/Assessments/assessment.queries';
import { usePlacementOptionsQuery } from '@/hooks/Company/StudentSchedules/studentSchedule.queries';
import { ClipboardCheck, Loader2, Save, X } from 'lucide-vue-next';
import type { PlacementOptionFilters } from '@/types/Company/StudentSchedules/studentSchedule';

const router = useRouter();
const authStore = useAuthStore();

// Akun perusahaan memilih dari alokasi (mentor-allocations:read), akun lain dari penempatan (placements:read)
const canPickPlacement = computed(() =>
  authStore.isCompanyUser
    ? authStore.hasPermission('mentor-allocations:read')
    : authStore.hasPermission('placements:read')
);
const canReadOptions = computed(() => authStore.hasPermission('industry-assessments:read'));

// Backend SubmitCompanyAssessmentRequest: notes max 1000, scores.*.notes max 500, scores.*.score numeric 0-100
const optionalText = (max: number, label: string) => z.string().max(max, `${label} maksimal ${max} karakter`).nullable().optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : null));

const schema = toTypedSchema(z.object({
  internship_placement_id: z.number({ required_error: 'Penempatan wajib dipilih', invalid_type_error: 'Penempatan wajib dipilih' }).int().min(1, 'Penempatan wajib dipilih'),
  company_assessment_template_id: z.number({ required_error: 'Template penilaian wajib dipilih', invalid_type_error: 'Template penilaian wajib dipilih' }).int().min(1, 'Template penilaian wajib dipilih'),
  notes: optionalText(1000, 'Catatan keseluruhan'),
  scores: z.array(z.object({
    template_item_id: z.number().int().min(1),
    score: z.number({ required_error: 'Skor wajib diisi', invalid_type_error: 'Skor harus berupa angka' }).min(0, 'Minimal 0').max(100, 'Maksimal 100')
  })).min(1, 'Minimal satu komponen nilai dibutuhkan')
}));

const { handleSubmit, setFieldValue, values, errors } = useForm({
  validationSchema: schema,
  initialValues: {
    notes: null,
    scores: []
  }
});

const { fields, replace } = useFieldArray('scores');

// Pemilih penempatan (dapat dicari)
const placementSearch = ref('');
const debouncedPlacementSearch = useDebounce(placementSearch, 400);
const placementFilters = computed<PlacementOptionFilters>(() => {
  const f: PlacementOptionFilters = { page: 1, per_page: 100 };
  if (debouncedPlacementSearch.value.trim() !== '') f.search = debouncedPlacementSearch.value.trim();
  return f;
});

// Backend (updateOrCreate per penempatan) menimpa penilaian yang sudah ada, jadi penempatan yang
// sudah dinilai ditandai dan penimpaan dikonfirmasi. Daftar diambil dari penilaian yang sudah tersimpan.
const { data: existingAssessmentsData } = useCompanyAssessmentsQuery(ref({ page: 1, per_page: 100 }), canReadOptions);
const assessedPlacementIds = computed(() =>
  new Set((existingAssessmentsData.value?.data?.data ?? []).map((a) => a.internship_placement_id))
);
const { data: placementsData, isFetching: isFetchingPlacements } = usePlacementOptionsQuery(placementFilters, canPickPlacement);
const placementOptions = computed(() => placementsData.value?.data?.data ?? []);

const selectedPlacement = computed(() => placementOptions.value.find((p) => p.id === values.internship_placement_id) ?? null);

// Template dipilih dari filter-options (terbatas ke perusahaan akun untuk akun perusahaan)
const { data: filterOptions } = useCompanyAssessmentFilterOptionsQuery(canReadOptions);
const templateOptions = computed(() => {
  const all = filterOptions.value?.data?.assessment_templates ?? [];
  const companyId = selectedPlacement.value?.company?.id;
  if (!companyId) return all;
  const matched = all.filter((t) => t.company_id === companyId);
  return matched.length > 0 ? matched : all;
});

// Detail template butuh company-assessment-templates:read (GET show); tanpa izin itu komponen skor tidak dapat dimuat
const canReadTemplates = computed(() => authStore.hasPermission('company-assessment-templates:read'));
const templateId = computed(() => (canReadTemplates.value ? values.company_assessment_template_id ?? null : null));
const { data: templateDetail, isFetching: isFetchingTemplate } = useCompanyAssessmentTemplateQuery(templateId);

const items = computed(() => templateDetail.value?.data?.items ?? []);

watch(templateDetail, (newVal) => {
  if (newVal?.data?.items) {
    replace(newVal.data.items.map((item) => ({
      template_item_id: item.id,
      score: undefined as unknown as number
    })));
  } else {
    replace([]);
  }
});

watch(templateOptions, (options) => {
  if (values.internship_placement_id && !values.company_assessment_template_id && options.length === 1) {
    setFieldValue('company_assessment_template_id', options[0].id);
  }
});

const fieldMeta = computed<ScoreFieldMeta[]>(() => fields.value.map((field, index) => ({
  key: field.key,
  name: items.value[index]?.component_name ?? '-',
  weight: items.value[index]?.weight ?? null
})));

const totalPreview = computed(() => {
  return (values.scores ?? []).reduce((sum, s, index) => {
    const weight = items.value[index]?.weight ?? 0;
    const score = typeof s?.score === 'number' ? s.score : 0;
    return sum + score * (weight / 100);
  }, 0);
});

const handleSelectPlacement = (val: unknown) => {
  setFieldValue('internship_placement_id', Number(val));
  setFieldValue('company_assessment_template_id', undefined as unknown as number);
  replace([]);
};

const handleSelectTemplate = (val: unknown) => {
  setFieldValue('company_assessment_template_id', Number(val));
  replace([]);
};

const { mutate: submitAssessment, isPending } = useSubmitCompanyAssessmentMutation();

const onSubmit = handleSubmit(async (formValues) => {
  if (assessedPlacementIds.value.has(formValues.internship_placement_id)) {
    const confirmed = await confirmDialog({
      title: 'Timpa Penilaian',
      message: 'Siswa ini sudah memiliki penilaian. Menyimpan akan menimpa nilai dan template penilaian sebelumnya. Lanjutkan?'
    });
    if (!confirmed) return;
  }

  submitAssessment(formValues, {
    onSuccess: () => {
      router.push({ name: 'company.assessments' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Input Penilaian Siswa"
      subtitle="Berikan nilai siswa PKL sesuai template penilaian perusahaan."
      backUrl="/dashboard/company/assessments"
      :icon="ClipboardCheck"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-8">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
        <div class="space-y-2">
          <Label>Cari Siswa</Label>
          <Input v-model="placementSearch" placeholder="Cari nama atau NIS siswa..." />
        </div>

        <FormField v-slot="{ componentField }" name="internship_placement_id">
          <FormItem>
            <FormLabel>Pilih Siswa / Penempatan PKL</FormLabel>
            <Select
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="handleSelectPlacement"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue :placeholder="isFetchingPlacements ? 'Memuat...' : 'Pilih Siswa...'" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="pl in placementOptions" :key="pl.id" :value="String(pl.id)">
                  {{ pl.student?.full_name || '-' }} - {{ pl.company?.name || 'Internal' }}
                  <span v-if="assessedPlacementIds.has(pl.id)" class="text-xs text-amber-600">(sudah dinilai)</span>
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="company_assessment_template_id">
          <FormItem class="md:col-span-2">
            <FormLabel>Template Penilaian</FormLabel>
            <Select
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              :disabled="!values.internship_placement_id"
              @update:model-value="handleSelectTemplate"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Template..." />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="tpl in templateOptions" :key="tpl.id" :value="String(tpl.id)">
                  {{ tpl.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="!canReadTemplates" class="text-xs text-amber-600">
              Anda tidak memiliki akses melihat template penilaian, sehingga komponen nilai tidak dapat dimuat.
            </p>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div v-if="isFetchingTemplate" class="flex flex-col items-center justify-center p-8 bg-slate-50 rounded-lg">
        <Loader2 class="w-8 h-8 animate-spin text-teal-600 mb-2" />
        <p class="text-sm text-slate-500">Memuat komponen template penilaian...</p>
      </div>

      <ScoreFields
        v-else-if="fields.length > 0"
        :items="fieldMeta"
        :total="totalPreview"
        :scores-error="errors.scores"
      />

      <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
        <Button type="button" variant="outline" @click="router.push({ name: 'company.assessments' })">
          <X class="w-4 h-4" />
          Batal
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending || fields.length === 0 || isFetchingTemplate">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          Submit Penilaian
        </Button>
      </div>
    </form>
  </div>
</template>
