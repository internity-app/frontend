<script setup lang="ts">
import InfoNote from '@/components/shared/InfoNote.vue';
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Building2, ClipboardList, Layers, Loader2, Plus, Save, School, SlidersHorizontal, Target, X } from '@lucide/vue';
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

const { handleSubmit, resetForm, setValues, values } = useZodForm({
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
  <form class="space-y-6" @submit.prevent="onSubmit">
    <InfoNote v-if="readonly" variant="warning">{{ t('assessment.templates.form.readonlyNotice') }}</InfoNote>

    <fieldset :disabled="readonly" class="min-w-0 space-y-6">
      <section class="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div class="flex items-start gap-3 border-b border-slate-100 pb-4">
          <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-navy-internity/10 text-navy-internity">
            <SlidersHorizontal class="size-4" />
          </span>
          <div>
            <h3 class="text-base font-bold text-navy-internity">{{ t('assessment.templates.form.basicInfoTitle') }}</h3>
            <p class="text-xs text-slate-500">{{ t('assessment.templates.form.basicInfoHint') }}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div class="space-y-2">
            <Label class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ t('assessment.templates.form.name') }}</Label>
            <Input v-model="values.name" :placeholder="t('assessment.templates.form.namePlaceholder')" />
          </div>

          <div class="space-y-2">
            <Label class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ t('assessment.templates.form.period') }}</Label>
            <Select :model-value="values.internship_period_id ? String(values.internship_period_id) : undefined" @update:model-value="(item) => (values.internship_period_id = Number(item))">
              <SelectTrigger class="w-full"><SelectValue :placeholder="t('assessment.templates.form.periodPlaceholder')" /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="period in periodOptions" :key="period.id" :value="String(period.id)">{{ period.name }}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2">
            <Label class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ t('assessment.templates.form.templateWeight') }}</Label>
            <div class="relative">
              <Input
                type="number"
                min="1"
                max="100"
                step="1"
                class="pr-8 font-mono font-semibold"
                :model-value="values.weight"
                @update:model-value="(val) => setValues({ weight: val === '' ? undefined : Number(val) })"
              />
              <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-slate-400">%</span>
            </div>
            <p class="text-xs text-slate-500">{{ t('assessment.templates.form.templateWeightHint') }}</p>
          </div>

          <div class="space-y-2">
            <Label class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ t('assessment.templates.form.description') }}</Label>
            <Textarea v-model="values.description" rows="2" :placeholder="t('assessment.templates.form.descriptionPlaceholder')" />
          </div>

          <div class="space-y-2 md:col-span-2">
            <Label class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ t('assessment.templates.form.mode') }}</Label>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                v-for="mode in ASSESSOR_MODES"
                :key="mode"
                type="button"
                class="flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition-all"
                :class="values.assessor_mode === mode
                  ? 'border-teal-internity bg-teal-soft-internity/45 ring-2 ring-teal-internity/20'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'"
                @click="values.assessor_mode = mode"
              >
                <div class="flex items-center gap-2">
                  <span
                    class="flex size-7 items-center justify-center rounded-lg"
                    :class="values.assessor_mode === mode ? 'bg-teal-internity text-white' : 'bg-slate-100 text-slate-500'"
                  >
                    <Layers v-if="mode === 'all'" class="size-3.5" />
                    <School v-else-if="mode === 'school'" class="size-3.5" />
                    <Building2 v-else class="size-3.5" />
                  </span>
                  <span class="text-sm font-bold text-navy-internity">{{ t(`assessment.mode.${mode}`) }}</span>
                </div>
                <p class="text-xs leading-relaxed text-slate-500">{{ t(`assessment.templates.form.modeHint.${mode}`) }}</p>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div class="flex items-start gap-3 border-b border-slate-100 pb-4">
          <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-soft-internity text-teal-internity">
            <Target class="size-4" />
          </span>
          <div>
            <h3 class="text-base font-bold text-navy-internity">{{ t('assessment.templates.form.targetTitle') }}</h3>
            <p class="text-xs text-slate-500">{{ t('assessment.templates.form.targetHint') }}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div v-if="showMajors(values.assessor_mode)" class="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
            <label class="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-navy-internity">
              <Checkbox v-model="values.is_all_majors" />
              {{ t('assessment.templates.form.allMajors') }}
            </label>
            <div v-if="!values.is_all_majors" class="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3">
              <label v-for="major in majorOptions" :key="major.id" class="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <Checkbox :model-value="values.major_ids?.includes(major.id)" @update:model-value="(checked) => toggleId('major_ids', major.id, checked)" />
                {{ major.name }}
              </label>
            </div>
          </div>

          <div v-if="showCompanies(values.assessor_mode)" class="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
            <label class="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-navy-internity">
              <Checkbox v-model="values.is_all_companies" />
              {{ t('assessment.templates.form.allCompanies') }}
            </label>
            <div v-if="!values.is_all_companies" class="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3">
              <label v-for="company in companyOptions" :key="company.id" class="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <Checkbox :model-value="values.company_ids?.includes(company.id)" @update:model-value="(checked) => toggleId('company_ids', company.id, checked)" />
                {{ company.name }}
              </label>
            </div>
          </div>
        </div>
      </section>

      <section class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div class="flex items-start gap-3">
            <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-navy-internity/10 text-navy-internity">
              <ClipboardList class="size-4" />
            </span>
            <div>
              <h3 class="text-base font-bold text-navy-internity">{{ t('assessment.templates.form.componentsTitle') }}</h3>
              <p class="text-xs text-slate-500">{{ t('assessment.templates.form.componentsHint') }}</p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" @click="addRootComponent">
            <Plus class="size-4" /> {{ t('assessment.templates.form.addComponent') }}
          </Button>
        </div>

        <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <WeightMeter :total="rootTotal" :label="t('assessment.templates.form.totalWeight')" />
        </div>

        <ComponentColumnHeader :is-root="true" :show-assessor="values.assessor_mode === 'all'" />

        <div class="space-y-3">
          <AssessmentComponentRow
            v-for="(component, index) in values.components"
            :key="component.id ?? index"
            :component="component"
            :depth="1"
            :index-label="String(index + 1)"
            :mode="values.assessor_mode ?? 'all'"
            @remove="removeRootComponent(index)"
          />
        </div>
      </section>
    </fieldset>

    <div class="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <label class="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-navy-internity">
        <Checkbox
          :model-value="readonly ? Boolean(template?.is_active) : values.is_active"
          @update:model-value="(checked) => readonly ? emit('toggleActive', checked) : (values.is_active = checked)"
        />
        {{ t('assessment.templates.form.active') }}
      </label>

      <div class="flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/assessment-templates')">
          <X class="size-4" />
          {{ t('assessment.common.cancel') }}
        </Button>
        <Button v-if="!readonly" type="submit" variant="navy" :disabled="pending || !weightsValid">
          <Loader2 v-if="pending" class="size-4 animate-spin" />
          <Save v-else class="size-4" />
          {{ t('assessment.templates.form.submit') }}
        </Button>
      </div>
    </div>
  </form>
</template>
