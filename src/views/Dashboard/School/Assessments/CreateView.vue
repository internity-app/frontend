<script setup lang="ts">
import { watch, computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm, useFieldArray } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useSubmitAssessmentMutation } from '@/hooks/School/Assessments/assessment.mutations';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAssessmentTemplateDetailQuery } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.queries';
import { ClipboardCheck, Loader2, Save, X } from 'lucide-vue-next';
import { useDebounce } from '@vueuse/core';
import type { PlacementFilters } from '@/types/School/Placements/placement';

const router = useRouter();

const { t } = useI18n();

const optionalText = (max: number) => z.string().max(max, t('schoolReports.assessments.validation.notesMax', { max })).nullable().optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : null));

const schema = computed(() => toTypedSchema(z.object({
  internship_placement_id: z.number({ required_error: t('schoolReports.assessments.validation.placementRequired'), invalid_type_error: t('schoolReports.assessments.validation.placementRequired') }).int().min(1, t('schoolReports.assessments.validation.placementRequired')),
  notes: optionalText(1000),
  scores: z.array(z.object({
    template_item_id: z.number().int().min(1),
    score: z.number({ required_error: t('schoolReports.assessments.validation.scoreRequired'), invalid_type_error: t('schoolReports.assessments.validation.scoreNumber') }).min(0, t('schoolReports.assessments.validation.scoreMin')).max(100, t('schoolReports.assessments.validation.scoreMax')),
  })).min(1, t('schoolReports.assessments.validation.scoresMin'))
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
const placementFilters = computed<PlacementFilters>(() => ({
  per_page: 100,
  ...(debouncedPlacementSearch.value.trim() ? { search: debouncedPlacementSearch.value.trim() } : {}),
}));
const { data: placementsData } = usePlacementsQuery(placementFilters);

const assessablePlacements = computed(() =>
  (placementsData.value?.data?.data || []).filter((p) => p.status !== 'Cancelled' && p.status !== 'Dropped')
);

const selectedPlacementId = computed(() => values.internship_placement_id || null);
const selectedPlacement = computed(() => assessablePlacements.value.find((p) => p.id === selectedPlacementId.value) || null);

const templateId = computed(() => selectedPlacement.value?.school_assessment_template?.id || null);
const { data: templateDetail, isFetching: isFetchingTemplate } = useAssessmentTemplateDetailQuery(templateId);

const isGeneratingForm = computed(() => isFetchingTemplate.value);

watch([selectedPlacementId, templateDetail], () => {
  const items = templateId.value ? templateDetail.value?.data?.items : undefined;
  replace((items || []).map((item) => ({ template_item_id: item.id as number, score: 0 })));
});

const { mutate: submitAssessment, isPending } = useSubmitAssessmentMutation();

const onSubmit = handleSubmit((formValues) => {
  submitAssessment(formValues, {
    onSuccess: () => {
      router.push({ name: 'school.assessments' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolReports.assessments.createView.title')"
      :subtitle="t('schoolReports.assessments.createView.subtitle')"
      backUrl="/dashboard/school/assessments"
      :icon="ClipboardCheck"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-8">
      
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
        <FormField v-slot="{ componentField }" name="internship_placement_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolReports.assessments.createView.selectLabel') }}</FormLabel>
            <Input v-model="placementSearch" :placeholder="t('schoolReports.assessments.createView.searchPlaceholder')" />
            <Select 
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="(val) => setFieldValue('internship_placement_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue :placeholder="t('schoolReports.assessments.createView.selectPlaceholder')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem 
                  v-for="pl in assessablePlacements"
                  :key="pl.id"
                  :value="String(pl.id)"
                >
                  {{ pl.student?.full_name || '-' }} - {{ pl.company?.name || pl.school_name || '-' }}
                </SelectItem>
                <div v-if="assessablePlacements.length === 0" class="px-2 py-1.5 text-sm text-slate-500">
                  {{ t('schoolReports.assessments.createView.noPlacement') }}
                </div>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div v-if="isGeneratingForm" class="flex flex-col items-center justify-center p-8 bg-slate-50 rounded-lg">
        <Loader2 class="w-8 h-8 animate-spin text-teal-600 mb-2" />
        <p class="text-sm text-slate-500">{{ t('schoolReports.assessments.createView.loadingTemplate') }}</p>
      </div>

      <div v-else-if="templateDetail?.data" class="space-y-6">
        <div>
          <h3 class="text-lg font-bold text-slate-800">{{ t('schoolReports.assessments.createView.componentsTitle', { name: templateDetail.data.name }) }}</h3>
          <p class="text-sm text-slate-500">{{ t('schoolReports.assessments.createView.fillRange') }}</p>
        </div>

        <div class="space-y-4">
          <div v-for="(field, index) in fields" :key="field.key" class="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-lg border border-slate-200 bg-slate-50">
            <div class="md:col-span-8 flex flex-col justify-center">
              <span class="font-bold text-navy-internity">{{ templateDetail.data.items[index]?.component_name }}</span>
              <span class="text-xs text-slate-500">{{ t('schoolReports.assessments.form.weight', { weight: templateDetail.data.items[index]?.weight }) }}</span>
            </div>
            
            <div class="md:col-span-4">
              <FormField :name="`scores[${index}].score`" v-slot="{ componentField }">
                <FormItem>
                  <FormLabel>{{ t('schoolReports.assessments.form.scoreLabel') }}</FormLabel>
                  <FormControl>
                    <Input type="number" min="0" max="100" v-bind="componentField" @update:model-value="(v) => componentField.onInput(Number(v))" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>
          </div>
          <div v-if="errors.scores" class="text-xs font-medium text-red-500 mt-2">
            {{ errors.scores }}
          </div>
        </div>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem>
            <FormLabel>{{ t('schoolReports.assessments.form.notesLabel') }}</FormLabel>
            <FormControl>
              <Textarea
                v-bind="componentField"
                rows="3"
                :placeholder="t('schoolReports.assessments.form.notesPlaceholder')"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div v-else-if="values.internship_placement_id && !templateId" class="text-center p-8 bg-amber-50 text-amber-800 rounded-lg">
        {{ t('schoolReports.assessments.createView.noTemplate') }}
      </div>

      <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/assessments')">
          <X class="w-4 h-4 " />
          {{ t('schoolReports.shared.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending || !templateDetail?.data || isGeneratingForm">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          {{ t('schoolReports.assessments.createView.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
