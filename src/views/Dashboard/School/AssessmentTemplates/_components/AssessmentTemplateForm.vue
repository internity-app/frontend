<script setup lang="ts">
import InfoNote from '@/components/shared/InfoNote.vue';
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AssessmentComponentRow from './AssessmentComponentRow.vue';
import ComponentColumnHeader from './ComponentColumnHeader.vue';
import WeightMeter from './WeightMeter.vue';
import { useAssessmentTemplateFormOptionsQuery } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.queries';
import { groupWeightsValid, isTotalHundred, sumWeights } from '@/lib/domain/assessment';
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

const readonly = computed(() => props.template?.has_assessments === true);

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

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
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

const addRootComponent = () => values.components.push(newComponent());
const removeRootComponent = (index: number) => values.components.splice(index, 1);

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
const companyOptions = computed(() => formOptions.value?.data?.companies ?? []);

watch(periodOptions, (options) => {
  if (props.template || values.internship_period_id) return;
  const active = options.find((period) => period.is_active);
  if (active) values.internship_period_id = active.id;
});

const toggleId = (field: 'major_ids' | 'company_ids', id: number, checked: boolean) => {
  const current = values[field] ?? [];
  values[field] = checked ? [...current, id] : current.filter((item) => item !== id);
};

watch(() => values.assessor_mode, (mode) => {
  if (!showMajors(mode)) {
    values.is_all_majors = true;
    values.major_ids = [];
  }
  if (!showCompanies(mode)) {
    values.is_all_companies = true;
    values.company_ids = [];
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
        <div class="space-y-2">
          <Label>{{ t('assessment.templates.form.name') }}</Label>
          <Input v-model="values.name" :placeholder="t('assessment.templates.form.namePlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('assessment.templates.form.period') }}</Label>
          <Select :model-value="values.internship_period_id ? String(values.internship_period_id) : undefined" @update:model-value="(item) => (values.internship_period_id = Number(item))">
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('assessment.templates.form.periodPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="period in periodOptions" :key="period.id" :value="String(period.id)">{{ period.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <Label>{{ t('assessment.templates.form.templateWeight') }}</Label>
          <Input
            type="number"
            min="1"
            max="100"
            step="1"
            :model-value="values.weight"
            @update:model-value="(val) => (values.weight = val === '' ? (undefined as unknown as number) : Number(val))"
          />
          <p class="text-xs text-slate-500">{{ t('assessment.templates.form.templateWeightHint') }}</p>
        </div>

        <div class="space-y-2">
          <Label>{{ t('assessment.templates.form.mode') }}</Label>
          <Select :model-value="values.assessor_mode" @update:model-value="(val) => (values.assessor_mode = val as AssessorMode)">
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="mode in ASSESSOR_MODES" :key="mode" :value="mode">{{ t(`assessment.mode.${mode}`) }}</SelectItem>
            </SelectContent>
          </Select>
          <p class="text-xs text-slate-500">{{ t(`assessment.templates.form.modeHint.${values.assessor_mode}`) }}</p>
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('assessment.templates.form.description') }}</Label>
          <Textarea v-model="values.description" rows="2" :placeholder="t('assessment.templates.form.descriptionPlaceholder')" />
        </div>
      </div>

      <div class="space-y-4 pb-6 border-b border-slate-100">
        <div>
          <h3 class="text-lg font-bold text-slate-800">{{ t('assessment.templates.form.targetTitle') }}</h3>
          <p class="text-sm text-slate-500">{{ t('assessment.templates.form.targetHint') }}</p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div v-if="showMajors(values.assessor_mode)" class="space-y-3">
            <label class="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input v-model="values.is_all_majors" type="checkbox" class="h-4 w-4 rounded border-slate-300 accent-navy-internity" />
              {{ t('assessment.templates.form.allMajors') }}
            </label>
            <div v-if="!values.is_all_majors" class="space-y-2">
              <div class="max-h-48 overflow-y-auto rounded-md border border-slate-200 p-3 space-y-2">
                <label v-for="major in majorOptions" :key="major.id" class="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" :checked="values.major_ids?.includes(major.id)" class="h-4 w-4 rounded border-slate-300 accent-navy-internity" @change="toggleId('major_ids', major.id, ($event.target as HTMLInputElement).checked)" />
                  {{ major.name }}
                </label>
              </div>
            </div>
          </div>

          <div v-if="showCompanies(values.assessor_mode)" class="space-y-3">
            <label class="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input v-model="values.is_all_companies" type="checkbox" class="h-4 w-4 rounded border-slate-300 accent-navy-internity" />
              {{ t('assessment.templates.form.allCompanies') }}
            </label>
            <div v-if="!values.is_all_companies" class="space-y-2">
              <div class="max-h-48 overflow-y-auto rounded-md border border-slate-200 p-3 space-y-2">
                <label v-for="company in companyOptions" :key="company.id" class="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" :checked="values.company_ids?.includes(company.id)" class="h-4 w-4 rounded border-slate-300 accent-navy-internity" @change="toggleId('company_ids', company.id, ($event.target as HTMLInputElement).checked)" />
                  {{ company.name }}
                </label>
              </div>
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

        <ComponentColumnHeader :is-root="true" :show-assessor="values.assessor_mode === 'all'" />

        <AssessmentComponentRow
          v-for="(component, index) in values.components"
          :key="component.id ?? index"
          :component="component"
          :depth="1"
          :mode="values.assessor_mode ?? 'all'"
          @remove="removeRootComponent(index)"
        />

        <Button type="button" variant="outline" size="sm" @click="addRootComponent">
          <Plus class="w-4 h-4" /> {{ t('assessment.templates.form.addComponent') }}
        </Button>
      </div>
    </fieldset>

    <div class="pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-slate-100">
      <label class="flex items-center gap-2 text-sm font-medium cursor-pointer">
        <input
          type="checkbox"
          :checked="readonly ? template?.is_active : values.is_active"
          class="h-4 w-4 rounded border-slate-300 accent-navy-internity"
          @change="(event) => readonly ? emit('toggleActive', (event.target as HTMLInputElement).checked) : (values.is_active = (event.target as HTMLInputElement).checked)"
        />
        {{ t('assessment.templates.form.active') }}
      </label>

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
