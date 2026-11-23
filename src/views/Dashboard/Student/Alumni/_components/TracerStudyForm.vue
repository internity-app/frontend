<script setup lang="ts">
import InfoNote from '@/components/shared/InfoNote.vue';
import { computed, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Briefcase, GraduationCap, Store, Sparkles, Loader2, Send, Plus, Trash2 } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  CAREER_STATUS_OPTIONS,
  CAREER_STATUSES_REQUIRING_INSTITUTION,
  CAREER_STATUSES_WITH_INCOME,
  INCOME_RANGE_OPTIONS,
  MAX_TRACER_CONDITIONS,
} from '@/types/Student/Alumni/alumni';
import type { AlumniCareerStatus, StoreAlumniTracerPayload, TracerStudy } from '@/types/Student/Alumni/alumni';

const { t } = useI18n();

const props = defineProps<{
  initial?: TracerStudy | null;
  disabled?: boolean;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: StoreAlumniTracerPayload): void;
}>();

const CAREER_ICONS: Record<AlumniCareerStatus, Component> = {
  Employed: Briefcase,
  HigherEducation: GraduationCap,
  Entrepreneur: Store,
  Other: Sparkles,
};

type AlignedValue = 'yes' | 'no' | '';

interface ConditionFormValue {
  career_status: AlumniCareerStatus;
  institution_name: string;
  position_or_major: string;
  income_range: string;
  is_major_aligned: AlignedValue;
}

interface TracerFormValues {
  conditions: ConditionFormValue[];
  waiting_period_months: number | null;
  notes: string;
}

const institutionLabel = (status: AlumniCareerStatus) => t(`studentServices.alumni.form.institution.${status}`);
const positionLabel = (status: AlumniCareerStatus) => t(`studentServices.alumni.form.position.${status}`);

const schema = computed(() => {
  const conditionSchema = z.object({
    career_status: z.enum(['Employed', 'HigherEducation', 'Entrepreneur', 'Other'], {
      error: (issue) => (issue.input === undefined
        ? t('studentServices.alumni.form.validation.careerRequired')
        : t('studentServices.alumni.form.validation.careerRequired')),
    }),
    institution_name: z.string().max(200, t('studentServices.alumni.form.validation.institutionMax')),
    position_or_major: z.string().max(150, t('studentServices.alumni.form.validation.positionMax')),
    income_range: z.string().max(50, t('studentServices.alumni.form.validation.incomeMax')),
    is_major_aligned: z.enum(['yes', 'no', '']).refine((v) => v !== '', t('studentServices.alumni.form.validation.alignedRequired')),
  }).superRefine((data, ctx) => {
    if (CAREER_STATUSES_REQUIRING_INSTITUTION.includes(data.career_status) && !data.institution_name.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['institution_name'],
        message: t('studentServices.alumni.form.validation.institutionRequired', { label: institutionLabel(data.career_status) }),
      });
    }
  });

  return z.object({
    conditions: z.array(conditionSchema)
      .min(1, t('studentServices.alumni.form.validation.conditionsMin'))
      .max(MAX_TRACER_CONDITIONS, t('studentServices.alumni.form.validation.conditionsMax')),
    waiting_period_months: z.preprocess(
      (value) => (value === '' || value === null || value === undefined ? null : Number(value)),
      z.number({ error: t('studentServices.alumni.form.validation.waitingNumber') }).int(t('studentServices.alumni.form.validation.waitingInt')).min(0, t('studentServices.alumni.form.validation.waitingMin')).max(120, t('studentServices.alumni.form.validation.waitingMax')).nullable()
    ),
    notes: z.string().max(1000, t('studentServices.alumni.form.validation.notesMax')),
  }).superRefine((data, ctx) => {
    const seen = new Set<AlumniCareerStatus>();
    data.conditions.forEach((condition, index) => {
      if (seen.has(condition.career_status)) {
        ctx.addIssue({
          code: 'custom',
          path: ['conditions', index, 'career_status'],
          message: t('studentServices.alumni.form.validation.statusDuplicate'),
        });
      }
      seen.add(condition.career_status);
    });

    if (data.conditions.length > 1 && seen.has('Other')) {
      ctx.addIssue({
        code: 'custom',
        path: ['conditions'],
        message: t('studentServices.alumni.form.validation.otherExclusive'),
      });
    }
  });
});

const toFormCondition = (status: AlumniCareerStatus): ConditionFormValue => ({
  career_status: status,
  institution_name: '',
  position_or_major: '',
  income_range: '',
  is_major_aligned: '',
});

const tracer = props.initial;

const initialConditions: ConditionFormValue[] = tracer?.conditions.length
  ? tracer.conditions.map((condition) => ({
    career_status: condition.career_status,
    institution_name: condition.institution_name ?? '',
    position_or_major: condition.position_or_major ?? '',
    income_range: condition.income_range ?? '',
    is_major_aligned: condition.is_major_aligned ? 'yes' : 'no',
  }))
  : [toFormCondition('Employed')];

const { handleSubmit, values } = useZodForm<TracerFormValues>({
  schema,
  initialValues: {
    conditions: initialConditions,
    waiting_period_months: tracer?.waiting_period_months ?? null,
    notes: tracer?.notes ?? '',
  },
});

const currentConditions = computed(() => values.conditions ?? []);
const hasOther = computed(() => currentConditions.value.some((condition) => condition?.career_status === 'Other'));
const showWaiting = computed(() => currentConditions.value.some((condition) =>
  condition?.career_status !== undefined && CAREER_STATUSES_WITH_INCOME.includes(condition.career_status)
));

const isStatusSelectable = (status: AlumniCareerStatus, index: number) => {
  const usedElsewhere = currentConditions.value.some((condition, position) => position !== index && condition?.career_status === status);
  if (usedElsewhere) return false;
  return status !== 'Other' || currentConditions.value.length <= 1;
};

const statusOptionsFor = (index: number) => CAREER_STATUS_OPTIONS.filter((status) => isStatusSelectable(status, index));

const nextAvailableStatus = computed(() =>
  CAREER_STATUS_OPTIONS.find((status) => status !== 'Other' && !currentConditions.value.some((condition) => condition?.career_status === status))
);

const canAdd = computed(() =>
  !props.disabled && !hasOther.value && currentConditions.value.length < MAX_TRACER_CONDITIONS && nextAvailableStatus.value !== undefined
);

const addHint = computed(() => {
  if (hasOther.value) return t('studentServices.alumni.form.addDisabledOther');
  if (nextAvailableStatus.value === undefined || currentConditions.value.length >= MAX_TRACER_CONDITIONS) return t('studentServices.alumni.form.addDisabledMax');
  return '';
});

const handleAdd = () => {
  const status = nextAvailableStatus.value;
  if (status) values.conditions.push(toFormCondition(status));
};

const handleRemove = (index: number) => {
  values.conditions.splice(index, 1);
};

const updateCondition = (index: number, changes: Partial<ConditionFormValue>) => {
  const current = values.conditions[index];
  if (current) Object.assign(current, changes);
};

const handleStatusChange = (index: number, value: unknown) => {
  updateCondition(index, { career_status: String(value) as AlumniCareerStatus });
};

const onSubmit = handleSubmit((formValues) => {
  emit('submit', {
    conditions: formValues.conditions.map((condition) => ({
      career_status: condition.career_status,
      institution_name: condition.institution_name.trim() || null,
      position_or_major: condition.position_or_major.trim() || null,
      income_range: CAREER_STATUSES_WITH_INCOME.includes(condition.career_status) ? condition.income_range || null : null,
      is_major_aligned: condition.is_major_aligned === 'yes',
    })),
    waiting_period_months: showWaiting.value ? formValues.waiting_period_months : null,
    notes: formValues.notes.trim() || null,
  });
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <fieldset :disabled="disabled" class="space-y-6 disabled:opacity-60">
      <InfoNote>{{ t('studentServices.alumni.form.yearlyHint', { year: new Date().getFullYear() }) }}</InfoNote>

      <div class="space-y-4">
        <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div class="space-y-1">
            <h3 class="text-sm font-bold text-navy-internity">{{ t('studentServices.alumni.form.currentActivity') }}</h3>
            <p class="text-xs text-slate-500">{{ t('studentServices.alumni.form.conditionsHint') }}</p>
          </div>
          <Button type="button" variant="outline" :disabled="!canAdd" @click="handleAdd">
            <Plus class="w-4 h-4" /> {{ t('studentServices.alumni.form.addCondition') }}
          </Button>
        </div>

        <p v-if="addHint && !disabled" class="text-xs text-slate-500">{{ addHint }}</p>

        <div
          v-for="(condition, index) in values.conditions"
          :key="index"
          class="space-y-4 rounded-xl border border-slate-200 p-4"
        >
          <div class="flex items-center justify-between gap-4">
            <p class="text-sm font-bold text-slate-700">{{ t('studentServices.alumni.form.conditionNumber', { number: index + 1 }) }}</p>
            <Button
              type="button"
              variant="destructive"
              size="icon"
              :title="t('studentServices.alumni.form.removeCondition')"
              :disabled="disabled || values.conditions.length <= 1"
              @click="handleRemove(index)"
            >
              <Trash2 class="w-4 h-4" />
            </Button>
          </div>

          <div class="space-y-2">
            <Label>{{ t('studentServices.alumni.form.conditionStatus') }}</Label>
            <RadioGroup
              :model-value="condition.career_status"
              :disabled="disabled"
              class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
              @update:model-value="(val) => handleStatusChange(index, val)"
            >
              <label
                v-for="option in statusOptionsFor(index)"
                :key="option"
                class="flex items-center gap-3 rounded-xl border p-4 transition-colors"
                :class="[
                  condition.career_status === option ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white',
                  disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-slate-50',
                ]"
              >
                <RadioGroupItem :value="option" />
                <component :is="CAREER_ICONS[option]" class="w-5 h-5 text-teal-internity" />
                <span class="text-sm font-bold text-navy-internity">{{ t(`studentServices.alumni.careerStatus.${option}`) }}</span>
              </label>
            </RadioGroup>
          </div>

          <div v-if="condition.career_status" class="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div class="space-y-2">
              <Label>{{ institutionLabel(condition.career_status) }}</Label>
              <Input v-model="condition.institution_name" class="w-full" />
            </div>

            <div class="space-y-2">
              <Label>{{ t('studentServices.alumni.form.optional', { label: positionLabel(condition.career_status) }) }}</Label>
              <Input v-model="condition.position_or_major" class="w-full" />
            </div>

            <div v-if="CAREER_STATUSES_WITH_INCOME.includes(condition.career_status)" class="space-y-2">
              <Label>{{ t('studentServices.alumni.form.income') }}</Label>
              <Select
                :model-value="condition.income_range || undefined"
                :disabled="disabled"
                @update:model-value="(val) => updateCondition(index, { income_range: String(val) })"
              >
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentServices.alumni.form.incomePlaceholder')" /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="range in INCOME_RANGE_OPTIONS" :key="range" :value="range">{{ range }}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div class="space-y-2">
              <Label>{{ t('studentServices.alumni.form.aligned') }} <span class="text-red-500">*</span></Label>
              <Select
                :model-value="condition.is_major_aligned || undefined"
                :disabled="disabled"
                @update:model-value="(val) => updateCondition(index, { is_major_aligned: val === 'yes' ? 'yes' : 'no' })"
              >
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentServices.alumni.form.alignedPlaceholder')" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">{{ t('studentServices.alumni.form.alignedYes') }}</SelectItem>
                  <SelectItem value="no">{{ t('studentServices.alumni.form.alignedNo') }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div v-if="showWaiting" class="space-y-2 md:col-span-2">
          <Label>{{ t('studentServices.alumni.form.waiting') }}</Label>
          <Input
            :model-value="values.waiting_period_months ?? ''"
            type="number"
            min="0"
            max="120"
            class="w-full"
            :placeholder="t('studentServices.alumni.form.waitingPlaceholder')"
            @update:model-value="(val) => { values.waiting_period_months = val === '' ? null : Number(val); }"
          />
          <p class="text-sm text-muted-foreground">{{ t('studentServices.alumni.form.waitingHint') }}</p>
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('studentServices.alumni.form.notes') }}</Label>
          <Textarea v-model="values.notes" rows="3" :placeholder="t('studentServices.alumni.form.notesPlaceholder')" />
        </div>
      </div>
    </fieldset>

    <div class="flex justify-end">
      <Button type="submit" variant="navy" :disabled="disabled || isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Send v-else class="w-4 h-4" />
        {{ initial ? t('studentServices.alumni.form.submitUpdate') : t('studentServices.alumni.form.submitNew') }}
      </Button>
    </div>
  </form>
</template>
