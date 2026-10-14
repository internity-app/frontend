<script setup lang="ts">
import { watch, computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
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

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canPickPlacement = computed(() =>
  authStore.isCompanyUser
    ? authStore.hasPermission('mentor-allocations:read')
    : authStore.hasPermission('placements:read')
);
const canReadOptions = computed(() => authStore.hasPermission('industry-assessments:read'));

const optionalText = (max: number, message: string) => z.string().max(max, message).nullable().optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : null));

const schema = computed(() => toTypedSchema(z.object({
  internship_placement_id: z.number({ required_error: t('companyAssessment.assessments.validation.placementRequired'), invalid_type_error: t('companyAssessment.assessments.validation.placementRequired') }).int().min(1, t('companyAssessment.assessments.validation.placementRequired')),
  company_assessment_template_id: z.number({ required_error: t('companyAssessment.assessments.validation.templateRequired'), invalid_type_error: t('companyAssessment.assessments.validation.templateRequired') }).int().min(1, t('companyAssessment.assessments.validation.templateRequired')),
  notes: optionalText(1000, t('companyAssessment.assessments.validation.notesMax', { max: 1000 })),
  scores: z.array(z.object({
    template_item_id: z.number().int().min(1),
    score: z.number({ required_error: t('companyAssessment.assessments.validation.scoreRequired'), invalid_type_error: t('companyAssessment.assessments.validation.scoreNumber') }).min(0, t('companyAssessment.assessments.validation.scoreMin')).max(100, t('companyAssessment.assessments.validation.scoreMax'))
  })).min(1, t('companyAssessment.assessments.validation.scoresMin'))
})));

const { handleSubmit, setFieldValue, values, errors } = useForm({
  validationSchema: schema,
  initialValues: {
    notes: null,
    scores: []
  }
});

const { fields, replace } = useFieldArray('scores');

const placementSearch = ref('');
const debouncedPlacementSearch = useDebounce(placementSearch, 400);
const placementFilters = computed<PlacementOptionFilters>(() => {
  const f: PlacementOptionFilters = { page: 1, per_page: 100 };
  if (debouncedPlacementSearch.value.trim() !== '') f.search = debouncedPlacementSearch.value.trim();
  return f;
});

/**
 * Backend (updateOrCreate per penempatan) menimpa penilaian yang sudah ada,
 * sehingga penempatan yang sudah dinilai ditandai dan penimpaan dikonfirmasi.
 */
const { data: existingAssessmentsData } = useCompanyAssessmentsQuery(ref({ page: 1, per_page: 100 }), canReadOptions);
const assessedPlacementIds = computed(() =>
  new Set((existingAssessmentsData.value?.data?.data ?? []).map((a) => a.internship_placement_id))
);
const { data: placementsData, isFetching: isFetchingPlacements } = usePlacementOptionsQuery(placementFilters, canPickPlacement);
const placementOptions = computed(() => placementsData.value?.data?.data ?? []);

const selectedPlacement = computed(() => placementOptions.value.find((p) => p.id === values.internship_placement_id) ?? null);

const { data: filterOptions } = useCompanyAssessmentFilterOptionsQuery(canReadOptions);
const templateOptions = computed(() => {
  const all = filterOptions.value?.data?.assessment_templates ?? [];
  const companyId = selectedPlacement.value?.company?.id;
  if (!companyId) return all;
  const matched = all.filter((tpl) => tpl.company_id === companyId);
  return matched.length > 0 ? matched : all;
});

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
      title: t('companyAssessment.assessments.create.overwriteTitle'),
      message: t('companyAssessment.assessments.create.overwriteMessage')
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
      :title="t('companyAssessment.assessments.create.title')"
      :subtitle="t('companyAssessment.assessments.create.subtitle')"
      backUrl="/dashboard/company/assessments"
      :icon="ClipboardCheck"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-8">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
        <div class="space-y-2">
          <Label>{{ t('companyAssessment.assessments.create.searchStudent') }}</Label>
          <Input v-model="placementSearch" :placeholder="t('companyAssessment.assessments.create.searchPlaceholder')" />
        </div>

        <FormField v-slot="{ componentField }" name="internship_placement_id">
          <FormItem>
            <FormLabel>{{ t('companyAssessment.assessments.create.placementLabel') }}</FormLabel>
            <Select
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="handleSelectPlacement"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue :placeholder="isFetchingPlacements ? t('common.state.loading') : t('companyAssessment.assessments.create.placementPlaceholder')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="pl in placementOptions" :key="pl.id" :value="String(pl.id)">
                  {{ pl.student?.full_name || '-' }} - {{ pl.company?.name || t('companyAssessment.assessments.create.internal') }}
                  <span v-if="assessedPlacementIds.has(pl.id)" class="text-xs text-amber-600">{{ t('companyAssessment.assessments.create.assessed') }}</span>
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="company_assessment_template_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('companyAssessment.assessments.create.templateLabel') }}</FormLabel>
            <Select
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              :disabled="!values.internship_placement_id"
              @update:model-value="handleSelectTemplate"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue :placeholder="t('companyAssessment.assessments.create.templatePlaceholder')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="tpl in templateOptions" :key="tpl.id" :value="String(tpl.id)">
                  {{ tpl.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="!canReadTemplates" class="text-xs text-amber-600">
              {{ t('companyAssessment.assessments.create.noTemplateAccess') }}
            </p>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div v-if="isFetchingTemplate" class="flex flex-col items-center justify-center p-8 bg-slate-50 rounded-lg">
        <Loader2 class="w-8 h-8 animate-spin text-teal-600 mb-2" />
        <p class="text-sm text-slate-500">{{ t('companyAssessment.assessments.create.loadingTemplate') }}</p>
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
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending || fields.length === 0 || isFetchingTemplate">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ t('companyAssessment.assessments.create.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
