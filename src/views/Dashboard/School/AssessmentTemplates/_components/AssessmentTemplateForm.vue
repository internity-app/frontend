<script setup lang="ts">
import InfoNote from '@/components/ui/InfoNote.vue';
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm, useFieldArray } from 'vee-validate';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import AssessmentComponentRow from './AssessmentComponentRow.vue';
import ComponentColumnHeader from './ComponentColumnHeader.vue';
import WeightMeter from './WeightMeter.vue';
import { useAssessmentTemplateFormOptionsQuery } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.queries';
import { groupWeightsValid, isTotalHundred, sumWeights } from '@/lib/assessment';
import { numericInput } from '@/lib/utils';
import { Loader2, Plus, Save, X } from '@lucide/vue';
import {
  ASSESSOR_MODES,
  type AssessmentComponent,
  type AssessmentTemplate,
  type AssessmentTemplateComponentPayload,
  type AssessmentTemplatePayload,
  type AssessorMode,
  type AssessorSide,
} from '@/types/School/AssessmentTemplates/assessmentTemplate';

const props = defineProps<{
  template?: AssessmentTemplate | null;
  pending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: AssessmentTemplatePayload): void;
  (e: 'toggleActive', value: boolean): void;
}>();

const { t } = useI18n();
const router = useRouter();

/** Template yang sudah dipakai menilai tidak bisa diubah; hanya status aktifnya. */
const readonly = computed(() => props.template?.has_assessments === true);

/** Target mengikuti jenis penilai: jurusan hanya untuk 'school'/'all', perusahaan hanya untuk 'company'/'all'. */
const showMajors = (mode?: AssessorMode) => mode !== 'company';
const showCompanies = (mode?: AssessorMode) => mode !== 'school';

interface ComponentValues {
  id?: number;
  name: string;
  assessor?: AssessorSide;
  weight: number;
  children: ComponentValues[];
}

const schema = computed(() => {
  const weight = numericInput(z.number({ message: t('assessment.templates.validation.weightRequired') })
    .min(0, t('assessment.templates.validation.weightMin'))
    .max(100, t('assessment.templates.validation.weightMax')));

  const componentSchema: z.ZodType<ComponentValues> = z.lazy(() => z.object({
    id: z.number().optional(),
    name: z.string().trim().min(1, t('assessment.templates.validation.componentRequired')).max(100, t('assessment.templates.validation.max100')),
    assessor: z.enum(['school', 'company']).optional(),
    weight,
    children: z.array(componentSchema),
  }));

  return z.object({
    name: z.string().trim().min(1, t('assessment.templates.validation.nameRequired')).max(100, t('assessment.templates.validation.max100')),
    description: z.string().max(1000, t('assessment.templates.validation.descriptionMax', { max: 1000 })).nullable().optional()
      .transform((value) => (value && value.trim() !== '' ? value.trim() : null)),
    weight: numericInput(z.number({ message: t('assessment.templates.validation.weightRequired') })
      .min(1, t('assessment.templates.validation.templateWeightMin'))
      .max(100, t('assessment.templates.validation.weightMax'))),
    internship_period_id: z.number({ message: t('assessment.templates.validation.periodRequired') }).int().min(1, t('assessment.templates.validation.periodRequired')),
    assessor_mode: z.enum(['school', 'company', 'all'], { message: t('assessment.templates.validation.modeRequired') }),
    is_all_majors: z.boolean(),
    major_ids: z.array(z.number()),
    is_all_companies: z.boolean(),
    company_ids: z.array(z.number()),
    is_active: z.boolean(),
    components: z.array(componentSchema).min(1, t('assessment.templates.validation.componentsMin')),
  }).superRefine((data, ctx) => {
    if (showMajors(data.assessor_mode) && !data.is_all_majors && data.major_ids.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['major_ids'], message: t('assessment.templates.validation.majorsRequired') });
    }
    if (showCompanies(data.assessor_mode) && !data.is_all_companies && data.company_ids.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['company_ids'], message: t('assessment.templates.validation.companiesRequired') });
    }
    const checkGroup = (nodes: ComponentValues[], path: Array<string | number>, isRoot: boolean) => {
      const total = sumWeights(nodes);
      if (nodes.length > 0 && !isTotalHundred(total)) {
        ctx.addIssue({ code: 'custom', path, message: t(isRoot ? 'assessment.templates.validation.totalExact' : 'assessment.templates.validation.subTotalExact', { total }) });
      }
      nodes.forEach((node, index) => {
        if (isRoot && data.assessor_mode === 'all' && !node.assessor) {
          ctx.addIssue({ code: 'custom', path: [...path, index, 'assessor'], message: t('assessment.templates.validation.assessorRequired') });
        }
        checkGroup(node.children, [...path, index, 'children'], false);
      });
    };
    checkGroup(data.components, ['components'], true);
  });
});

const toComponentValues = (nodes: AssessmentComponent[], isRoot = true): ComponentValues[] =>
  nodes.map((node) => ({
    id: node.id,
    name: node.name,
    assessor: isRoot ? node.assessor : undefined,
    weight: node.weight,
    children: toComponentValues(node.children, false),
  }));

const toPayloadComponents = (nodes: ComponentValues[], withAssessor: boolean): AssessmentTemplateComponentPayload[] =>
  nodes.map((node, index) => ({
    id: node.id,
    name: node.name,
    assessor: withAssessor ? node.assessor : undefined,
    weight: node.weight,
    display_order: index + 1,
    children: toPayloadComponents(node.children, false),
  }));

const newComponent = (weight = 0): ComponentValues => ({ name: '', assessor: 'school', weight, children: [] });

const { handleSubmit, setFieldValue, resetForm, values, errors } = useForm({
  validationSchema: schema,
  initialValues: {
    name: '',
    description: null,
    weight: 100,
    internship_period_id: undefined,
    assessor_mode: 'all',
    is_all_majors: true,
    major_ids: [],
    is_all_companies: true,
    company_ids: [],
    is_active: true,
    components: [newComponent(100)],
  },
});

const { fields, push, remove } = useFieldArray('components');

watch(() => props.template, (template) => {
  if (!template) return;
  resetForm({
    values: {
      name: template.name,
      description: template.description,
      weight: template.weight,
      internship_period_id: template.internship_period_id,
      assessor_mode: template.assessor_mode,
      is_all_majors: template.is_all_majors,
      major_ids: (template.majors ?? []).map((major) => major.id),
      is_all_companies: template.is_all_companies,
      company_ids: (template.companies ?? []).map((company) => company.id),
      is_active: template.is_active,
      components: toComponentValues(template.components ?? []),
    },
  });
}, { immediate: true });

const { data: formOptions } = useAssessmentTemplateFormOptionsQuery();
const periodOptions = computed(() => formOptions.value?.data?.internship_periods ?? []);
const majorOptions = computed(() => formOptions.value?.data?.majors ?? []);
/** Backend hanya menerima mitra aktif sekolah; perusahaan lama yang sudah tidak aktif dibuang saat simpan. */
const companyOptions = computed(() => formOptions.value?.data?.companies ?? []);

watch(periodOptions, (options) => {
  if (props.template || values.internship_period_id) return;
  const active = options.find((period) => period.is_active);
  if (active) setFieldValue('internship_period_id', active.id);
});

const toggleId = (field: 'major_ids' | 'company_ids', id: number, checked: boolean) => {
  const current = values[field] ?? [];
  setFieldValue(field, checked ? [...current, id] : current.filter((item) => item !== id));
};

/** Mengganti jenis penilai mereset target yang disembunyikan menjadi "semua". */
watch(() => values.assessor_mode, (mode) => {
  if (!showMajors(mode)) {
    setFieldValue('is_all_majors', true);
    setFieldValue('major_ids', []);
  }
  if (!showCompanies(mode)) {
    setFieldValue('is_all_companies', true);
    setFieldValue('company_ids', []);
  }
});

const rootTotal = computed(() => sumWeights(values.components ?? []));
const weightsValid = computed(() => groupWeightsValid(values.components ?? []));

const onSubmit = handleSubmit((formValues) => {
  const mode = formValues.assessor_mode;
  const allMajors = !showMajors(mode) || formValues.is_all_majors;
  const allCompanies = !showCompanies(mode) || formValues.is_all_companies;
  emit('submit', {
    name: formValues.name,
    description: formValues.description ?? null,
    weight: formValues.weight,
    internship_period_id: formValues.internship_period_id,
    assessor_mode: mode,
    is_all_majors: allMajors,
    major_ids: allMajors ? undefined : formValues.major_ids,
    is_all_companies: allCompanies,
    company_ids: allCompanies ? undefined : formValues.company_ids.filter((id) => companyOptions.value.some((company) => company.id === id)),
    is_active: formValues.is_active,
    components: toPayloadComponents(formValues.components, mode === 'all'),
  });
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <InfoNote v-if="readonly" variant="warning">{{ t('assessment.templates.form.readonlyNotice') }}</InfoNote>

    <fieldset :disabled="readonly" class="min-w-0 space-y-8">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <FormLabel>{{ t('assessment.templates.form.name') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('assessment.templates.form.namePlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ value, handleChange }" name="internship_period_id">
          <FormItem>
            <FormLabel>{{ t('assessment.templates.form.period') }}</FormLabel>
            <Select :model-value="value ? String(value) : undefined" @update:model-value="(item) => handleChange(Number(item))">
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('assessment.templates.form.periodPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="period in periodOptions" :key="period.id" :value="String(period.id)">{{ period.name }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="weight">
          <FormItem>
            <FormLabel>{{ t('assessment.templates.form.templateWeight') }}</FormLabel>
            <FormControl>
              <Input type="number" min="1" max="100" step="1" v-bind="componentField" />
            </FormControl>
            <p class="text-xs text-slate-500">{{ t('assessment.templates.form.templateWeightHint') }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ value, handleChange }" name="assessor_mode">
          <FormItem>
            <FormLabel>{{ t('assessment.templates.form.mode') }}</FormLabel>
            <Select :model-value="value" @update:model-value="handleChange">
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="mode in ASSESSOR_MODES" :key="mode" :value="mode">{{ t(`assessment.mode.${mode}`) }}</SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">{{ t(`assessment.templates.form.modeHint.${values.assessor_mode}`) }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="description">
          <FormItem>
            <FormLabel>{{ t('assessment.templates.form.description') }}</FormLabel>
            <FormControl>
              <Textarea rows="2" :placeholder="t('assessment.templates.form.descriptionPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="space-y-4 pb-6 border-b border-slate-100">
        <div>
          <h3 class="text-lg font-bold text-slate-800">{{ t('assessment.templates.form.targetTitle') }}</h3>
          <p class="text-sm text-slate-500">{{ t('assessment.templates.form.targetHint') }}</p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div v-if="showMajors(values.assessor_mode)" class="space-y-3">
          <FormField v-slot="{ value, handleChange }" name="is_all_majors">
            <FormItem>
              <label class="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input type="checkbox" :checked="value" class="h-4 w-4 rounded border-slate-300 accent-navy-internity" @change="handleChange(($event.target as HTMLInputElement).checked)" />
                {{ t('assessment.templates.form.allMajors') }}
              </label>
            </FormItem>
          </FormField>
          <div v-if="!values.is_all_majors" class="space-y-2">
            <div class="max-h-48 overflow-y-auto rounded-md border border-slate-200 p-3 space-y-2">
              <label v-for="major in majorOptions" :key="major.id" class="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" :checked="values.major_ids?.includes(major.id)" class="h-4 w-4 rounded border-slate-300 accent-navy-internity" @change="toggleId('major_ids', major.id, ($event.target as HTMLInputElement).checked)" />
                {{ major.name }}
              </label>
            </div>
            <p v-if="errors.major_ids" class="text-sm font-medium text-destructive">{{ errors.major_ids }}</p>
          </div>
        </div>

        <div v-if="showCompanies(values.assessor_mode)" class="space-y-3">
          <FormField v-slot="{ value, handleChange }" name="is_all_companies">
            <FormItem>
              <label class="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input type="checkbox" :checked="value" class="h-4 w-4 rounded border-slate-300 accent-navy-internity" @change="handleChange(($event.target as HTMLInputElement).checked)" />
                {{ t('assessment.templates.form.allCompanies') }}
              </label>
            </FormItem>
          </FormField>
          <div v-if="!values.is_all_companies" class="space-y-2">
            <div class="max-h-48 overflow-y-auto rounded-md border border-slate-200 p-3 space-y-2">
              <label v-for="company in companyOptions" :key="company.id" class="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" :checked="values.company_ids?.includes(company.id)" class="h-4 w-4 rounded border-slate-300 accent-navy-internity" @change="toggleId('company_ids', company.id, ($event.target as HTMLInputElement).checked)" />
                {{ company.name }}
              </label>
            </div>
            <p v-if="errors.company_ids" class="text-sm font-medium text-destructive">{{ errors.company_ids }}</p>
          </div>
        </div>
        </div>
      </div>

      <div class="space-y-4">
        <div>
          <h3 class="text-lg font-bold text-slate-800">{{ t('assessment.templates.form.componentsTitle') }}</h3>
          <p class="text-sm text-slate-500">{{ t('assessment.templates.form.componentsHint') }}</p>
        </div>

        <WeightMeter :total="rootTotal" :label="t('assessment.templates.form.totalWeight')" />
        <p v-if="typeof errors.components === 'string'" class="text-sm font-medium text-destructive">{{ errors.components }}</p>

        <ComponentColumnHeader :is-root="true" :show-assessor="values.assessor_mode === 'all'" />

        <AssessmentComponentRow
          v-for="(field, index) in fields"
          :key="field.key"
          :path="`components[${index}]`"
          :depth="1"
          :mode="values.assessor_mode ?? 'all'"
          @remove="remove(index)"
        />

        <Button type="button" variant="outline" size="sm" @click="push(newComponent())">
          <Plus class="w-4 h-4" /> {{ t('assessment.templates.form.addComponent') }}
        </Button>
      </div>
    </fieldset>

    <div class="pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-slate-100">
      <FormField v-slot="{ value, handleChange }" name="is_active">
        <label class="flex items-center gap-2 text-sm font-medium cursor-pointer">
          <input
            type="checkbox"
            :checked="readonly ? template?.is_active : value"
            class="h-4 w-4 rounded border-slate-300 accent-navy-internity"
            @change="(event) => readonly ? emit('toggleActive', (event.target as HTMLInputElement).checked) : handleChange((event.target as HTMLInputElement).checked)"
          />
          {{ t('assessment.templates.form.active') }}
        </label>
      </FormField>

      <div class="flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/assessment-templates')">
          <X class="w-4 h-4" />
          {{ t('assessment.common.cancel') }}
        </Button>
        <Button v-if="!readonly" type="submit" variant="navy" :disabled="pending || !weightsValid">
          <Loader2 v-if="pending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ t('assessment.templates.form.submit') }}
        </Button>
      </div>
    </div>
  </form>
</template>
