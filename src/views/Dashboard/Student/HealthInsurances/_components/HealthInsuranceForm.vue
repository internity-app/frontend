<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save, X } from '@lucide/vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import {
  HEALTH_INSURANCE_BPJS_PROVIDER,
  HEALTH_INSURANCE_CARD_NUMBER_MAX,
  HEALTH_INSURANCE_COVERAGE_CLASS_MAX,
  HEALTH_INSURANCE_NOTES_MAX,
  HEALTH_INSURANCE_PROVIDER_MAX,
  HEALTH_INSURANCE_TYPE_OPTIONS,
} from '@/types/Student/HealthInsurances/healthInsurance';
import type { HealthInsurance, HealthInsurancePayload, HealthInsuranceType } from '@/types/Student/HealthInsurances/healthInsurance';

const props = defineProps<{
  insurance?: HealthInsurance | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: HealthInsurancePayload): void;
}>();

const { t, te } = useI18n();
const router = useRouter();
const isEdit = computed(() => !!props.insurance);

const typeLabel = (type: HealthInsuranceType) => {
  const key = `healthInsurance.type.${type}`;
  return te(key) ? t(key) : type;
};

const schema = computed(() => z.object({
  insurance_type: z.enum(HEALTH_INSURANCE_TYPE_OPTIONS as [HealthInsuranceType, ...HealthInsuranceType[]], {
    required_error: t('healthInsurance.form.validation.insuranceTypeRequired'),
    invalid_type_error: t('healthInsurance.form.validation.insuranceTypeRequired'),
  }),
  provider_name: z.string().trim().max(HEALTH_INSURANCE_PROVIDER_MAX, t('healthInsurance.form.validation.providerNameMax', { max: HEALTH_INSURANCE_PROVIDER_MAX })).optional(),
  card_number: z.string({ required_error: t('healthInsurance.form.validation.cardNumberRequired') })
    .trim()
    .min(1, t('healthInsurance.form.validation.cardNumberRequired'))
    .max(HEALTH_INSURANCE_CARD_NUMBER_MAX, t('healthInsurance.form.validation.cardNumberMax', { max: HEALTH_INSURANCE_CARD_NUMBER_MAX })),
  coverage_class: z.string().trim().max(HEALTH_INSURANCE_COVERAGE_CLASS_MAX, t('healthInsurance.form.validation.coverageClassMax', { max: HEALTH_INSURANCE_COVERAGE_CLASS_MAX })),
  valid_until: z.string(),
  notes: z.string().trim().max(HEALTH_INSURANCE_NOTES_MAX, t('healthInsurance.form.validation.notesMax', { max: HEALTH_INSURANCE_NOTES_MAX })),
}).superRefine((data, ctx) => {
  if (data.insurance_type !== 'BPJS' && !data.provider_name) {
    ctx.addIssue({ code: 'custom', path: ['provider_name'], message: t('healthInsurance.form.validation.providerNameRequired') });
  }
}));

const BACKEND_FIELDS = [
  'insurance_type',
  'provider_name',
  'card_number',
  'coverage_class',
  'valid_until',
  'notes',
] as const;

const applyBackendErrors = (error: AxiosError<ApiErrorResponse>) => {
  const backendErrors = error.response?.data?.errors;
  if (error.response?.status !== 422 || !backendErrors) return;
  for (const field of BACKEND_FIELDS) {
    const message = backendErrors[field]?.[0];
    if (message) setFieldError(field, message);
  }
};

defineExpose({ applyBackendErrors });

interface HealthInsuranceFormValues {
  insurance_type: HealthInsuranceType | undefined;
  provider_name?: string;
  card_number: string;
  coverage_class: string;
  valid_until: string;
  notes: string;
}

const item = props.insurance;

const { handleSubmit, setFieldValue, setFieldError, values } = useForm<HealthInsuranceFormValues>({
  validationSchema: schema,
  initialValues: {
    insurance_type: item?.insurance_type,
    provider_name: item?.provider_name ?? '',
    card_number: item?.card_number ?? '',
    coverage_class: item?.coverage_class ?? '',
    valid_until: item?.valid_until ?? '',
    notes: item?.notes ?? '',
  },
});

const isBpjs = computed(() => values.insurance_type === 'BPJS');

watch(isBpjs, (bpjs) => {
  const provider = values.provider_name?.trim() ?? '';
  if (bpjs && !provider) setFieldValue('provider_name', HEALTH_INSURANCE_BPJS_PROVIDER);
  if (!bpjs && provider === HEALTH_INSURANCE_BPJS_PROVIDER) setFieldValue('provider_name', '');
});

const onSubmit = handleSubmit((formValues) => {
  if (!formValues.insurance_type) return;

  const payload: HealthInsurancePayload = {
    insurance_type: formValues.insurance_type,
    provider_name: formValues.provider_name?.trim() || null,
    card_number: formValues.card_number.trim(),
    coverage_class: formValues.coverage_class.trim() || null,
    valid_until: formValues.valid_until || null,
    notes: formValues.notes.trim() || null,
  };
  emit('submit', payload);
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('healthInsurance.form.detailsTitle') }}</h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="insurance_type">
          <FormItem>
            <FormLabel>{{ t('healthInsurance.form.insuranceType') }}</FormLabel>
            <Select
              :model-value="values.insurance_type"
              @update:model-value="(val) => setFieldValue('insurance_type', String(val) as HealthInsuranceType)"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('healthInsurance.form.insuranceTypePlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="type in HEALTH_INSURANCE_TYPE_OPTIONS" :key="type" :value="type">{{ typeLabel(type) }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="provider_name">
          <FormItem>
            <FormLabel>{{ isBpjs ? t('healthInsurance.form.providerNameOptional') : t('healthInsurance.form.providerName') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" :placeholder="isBpjs ? HEALTH_INSURANCE_BPJS_PROVIDER : t('healthInsurance.form.providerNamePlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="card_number">
          <FormItem>
            <FormLabel>{{ t('healthInsurance.form.cardNumber') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" :placeholder="t('healthInsurance.form.cardNumberPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="coverage_class">
          <FormItem>
            <FormLabel>{{ t('healthInsurance.form.coverageClass') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" :placeholder="t('healthInsurance.form.coverageClassPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="valid_until">
          <FormItem>
            <FormLabel>{{ t('healthInsurance.form.validUntil') }}</FormLabel>
            <FormControl>
              <DateInput v-bind="componentField" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <FormField v-slot="{ componentField }" name="notes">
        <FormItem>
          <FormLabel>{{ t('healthInsurance.form.notes') }}</FormLabel>
          <FormControl>
            <Textarea v-bind="componentField" rows="4" :placeholder="t('healthInsurance.form.notesPlaceholder')" />
          </FormControl>
          <FormDescription>{{ t('healthInsurance.form.notesCount', { count: values.notes?.length ?? 0, max: HEALTH_INSURANCE_NOTES_MAX }) }}</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'student.health-insurances' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? t('healthInsurance.form.submitEdit') : t('healthInsurance.form.submitCreate') }}
      </Button>
    </div>
  </form>
</template>
