<script setup lang="ts">
import { computed, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Briefcase, GraduationCap, Store, Sparkles, Loader2, Send } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import {
  CAREER_STATUS_OPTIONS,
  CAREER_STATUSES_REQUIRING_INSTITUTION,
  INCOME_RANGE_OPTIONS,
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

const institutionLabel = (status: AlumniCareerStatus) => t(`studentServices.alumni.form.institution.${status}`);
const positionLabel = (status: AlumniCareerStatus) => t(`studentServices.alumni.form.position.${status}`);

const schema = computed(() => z.object({
  career_status: z.enum(['Employed', 'HigherEducation', 'Entrepreneur', 'Other'], {
    required_error: t('studentServices.alumni.form.validation.careerRequired'),
    invalid_type_error: t('studentServices.alumni.form.validation.careerRequired'),
  }),
  institution_name: z.string().max(200, t('studentServices.alumni.form.validation.institutionMax')),
  position_or_major: z.string().max(150, t('studentServices.alumni.form.validation.positionMax')),
  income_range: z.string().max(50, t('studentServices.alumni.form.validation.incomeMax')),
  is_major_aligned: z.enum(['yes', 'no', '']).refine((v) => v !== '', t('studentServices.alumni.form.validation.alignedRequired')),
  waiting_period_months: z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? null : Number(value)),
    z.number({ invalid_type_error: t('studentServices.alumni.form.validation.waitingNumber') }).int(t('studentServices.alumni.form.validation.waitingInt')).min(0, t('studentServices.alumni.form.validation.waitingMin')).max(120, t('studentServices.alumni.form.validation.waitingMax')).nullable()
  ),
  notes: z.string().max(1000, t('studentServices.alumni.form.validation.notesMax')),
}).superRefine((data, ctx) => {
  if (CAREER_STATUSES_REQUIRING_INSTITUTION.includes(data.career_status) && !data.institution_name.trim()) {
    ctx.addIssue({
      code: 'custom',
      path: ['institution_name'],
      message: t('studentServices.alumni.form.validation.institutionRequired', { label: institutionLabel(data.career_status) }),
    });
  }
}));

interface TracerFormValues {
  career_status: AlumniCareerStatus | undefined;
  institution_name: string;
  position_or_major: string;
  income_range: string;
  is_major_aligned: 'yes' | 'no' | '';
  waiting_period_months: number | null;
  notes: string;
}

const tracer = props.initial;

const { handleSubmit, setFieldValue, values } = useForm<TracerFormValues>({
  validationSchema: schema,
  initialValues: {
    career_status: tracer?.career_status ?? undefined,
    institution_name: tracer?.institution_name ?? '',
    position_or_major: tracer?.position_or_major ?? '',
    income_range: tracer?.income_range ?? '',
    is_major_aligned: tracer ? (tracer.is_major_aligned ? 'yes' : 'no') : '',
    waiting_period_months: tracer?.waiting_period_months ?? null,
    notes: tracer?.notes ?? '',
  },
});

const status = computed(() => values.career_status);
const showIncome = computed(() => status.value === 'Employed' || status.value === 'Entrepreneur');
const showWaiting = computed(() => status.value === 'Employed' || status.value === 'Entrepreneur');

const onSubmit = handleSubmit((formValues) => {
  if (!formValues.career_status) return;

  emit('submit', {
    career_status: formValues.career_status,
    institution_name: formValues.institution_name.trim() || null,
    position_or_major: formValues.position_or_major.trim() || null,
    income_range: showIncome.value ? formValues.income_range || null : null,
    is_major_aligned: formValues.is_major_aligned === 'yes',
    waiting_period_months: showWaiting.value ? formValues.waiting_period_months : null,
    notes: formValues.notes.trim() || null,
  });
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <fieldset :disabled="disabled" class="space-y-6 disabled:opacity-60">
      <p class="text-xs text-slate-500">{{ t('studentServices.alumni.form.yearlyHint', { year: new Date().getFullYear() }) }}</p>

      <FormField name="career_status">
        <FormItem>
          <FormLabel>{{ t('studentServices.alumni.form.currentActivity') }}</FormLabel>
          <RadioGroup
            :model-value="values.career_status"
            :disabled="disabled"
            class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            @update:model-value="(val) => setFieldValue('career_status', String(val) as AlumniCareerStatus)"
          >
            <label
              v-for="option in CAREER_STATUS_OPTIONS"
              :key="option"
              class="flex items-center gap-3 rounded-xl border p-4 transition-colors"
              :class="[
                values.career_status === option ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white',
                disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-slate-50',
              ]"
            >
              <RadioGroupItem :value="option" />
              <component :is="CAREER_ICONS[option]" class="w-5 h-5 text-teal-internity" />
              <span class="text-sm font-bold text-navy-internity">{{ t(`studentServices.alumni.careerStatus.${option}`) }}</span>
            </label>
          </RadioGroup>
          <FormMessage />
        </FormItem>
      </FormField>

      <div v-if="status" class="grid grid-cols-1 gap-6 md:grid-cols-2">
        <FormField v-slot="{ componentField }" name="institution_name">
          <FormItem>
            <FormLabel>{{ institutionLabel(status) }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="position_or_major">
          <FormItem>
            <FormLabel>{{ t('studentServices.alumni.form.optional', { label: positionLabel(status) }) }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="showIncome" name="income_range">
          <FormItem>
            <FormLabel>{{ t('studentServices.alumni.form.income') }}</FormLabel>
            <Select
              :model-value="values.income_range || undefined"
              :disabled="disabled"
              @update:model-value="(val) => setFieldValue('income_range', String(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentServices.alumni.form.incomePlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="range in INCOME_RANGE_OPTIONS" :key="range" :value="range">{{ range }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="showWaiting" v-slot="{ componentField }" name="waiting_period_months">
          <FormItem>
            <FormLabel>{{ t('studentServices.alumni.form.waiting') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="number" min="0" max="120" class="w-full" :placeholder="t('studentServices.alumni.form.waitingPlaceholder')" />
            </FormControl>
            <FormDescription>{{ t('studentServices.alumni.form.waitingHint') }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="is_major_aligned">
          <FormItem>
            <FormLabel>{{ t('studentServices.alumni.form.aligned') }} <span class="text-red-500">*</span></FormLabel>
            <Select
              :model-value="values.is_major_aligned || undefined"
              :disabled="disabled"
              @update:model-value="(val) => setFieldValue('is_major_aligned', val === 'yes' ? 'yes' : 'no')"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentServices.alumni.form.alignedPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="yes">{{ t('studentServices.alumni.form.alignedYes') }}</SelectItem>
                <SelectItem value="no">{{ t('studentServices.alumni.form.alignedNo') }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('studentServices.alumni.form.notes') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('studentServices.alumni.form.notesPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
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
