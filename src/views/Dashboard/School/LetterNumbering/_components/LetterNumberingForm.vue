<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { numericInput } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DateInput } from '@/components/ui/date-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLetterNumberingPreviewQuery } from '@/hooks/School/LetterNumbering/letterNumbering.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { Loader2, Save, X } from '@lucide/vue';
import {
  COUNTER_RESET_PERIODS, LETTER_DOCUMENT_TYPES, LETTER_NUMBERING_TOKENS,
} from '@/types/School/LetterNumbering/letterNumbering';
import type {
  CounterResetPeriod, LetterDocumentType, LetterNumberingFormat, LetterNumberingFormatPayload, LetterNumberingPreviewPayload,
} from '@/types/School/LetterNumbering/letterNumbering';

const props = defineProps<{
  format?: LetterNumberingFormat;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: LetterNumberingFormatPayload): void;
}>();

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const schema = computed(() => z.object({
  document_type: z.enum(LETTER_DOCUMENT_TYPES, { required_error: t('schoolLetterNumbering.validation.typeRequired'), invalid_type_error: t('schoolLetterNumbering.validation.typeRequired') }),
  name: z.string({ required_error: t('schoolLetterNumbering.validation.nameRequired') }).trim().min(1, t('schoolLetterNumbering.validation.nameRequired')).max(100, t('schoolLetterNumbering.validation.nameMax')),
  format_pattern: z.string({ required_error: t('schoolLetterNumbering.validation.patternRequired') }).trim().min(1, t('schoolLetterNumbering.validation.patternRequired')).max(255, t('schoolLetterNumbering.validation.patternMax')),
  counter_reset_period: z.enum(COUNTER_RESET_PERIODS),
  current_counter: numericInput(z.number({ invalid_type_error: t('schoolLetterNumbering.validation.counterInt') })
    .int(t('schoolLetterNumbering.validation.counterInt'))
    .min(0, t('schoolLetterNumbering.validation.counterMin'))),
  is_active: z.enum(['active', 'inactive']),
}));

const { handleSubmit, values } = useZodForm({
  schema,
  initialValues: {
    document_type: props.format?.document_type as LetterDocumentType | undefined,
    name: props.format?.name ?? '',
    format_pattern: props.format?.format_pattern ?? '',
    counter_reset_period: (props.format?.counter_reset_period ?? 'annual') as CounterResetPeriod,
    current_counter: props.format?.current_counter ?? 0,
    is_active: props.format?.is_active === false ? 'inactive' : 'active',
  },
});

const canPreview = authStore.hasPermission('letter-numbering-formats:read')
  || authStore.hasPermission('letter-numbering-formats:create')
  || authStore.hasPermission('letter-numbering-formats:update');

const previewDate = ref('');
const customValues = ref<Record<string, string>>({});
const debouncedPattern = useDebounce(computed(() => values.format_pattern ?? ''), 500);

const previewPayload = computed<LetterNumberingPreviewPayload>(() => ({
  format_pattern: debouncedPattern.value,
  custom_values: customValues.value,
  sample_counter: Math.max(1, (values.current_counter ?? 0) + 1),
  reference_date: previewDate.value || undefined,
}));

const { data: previewData } = canPreview ? useLetterNumberingPreviewQuery(previewPayload) : { data: ref(undefined) };
const preview = computed(() => previewData.value?.data);

const tokenLabel = (token: string) => `{${token}}`;

const onSubmit = handleSubmit((formValues) => {
  emit('submit', {
    document_type: formValues.document_type,
    name: formValues.name.trim(),
    format_pattern: formValues.format_pattern.trim(),
    counter_reset_period: formValues.counter_reset_period,
    current_counter: formValues.current_counter,
    is_active: formValues.is_active === 'active',
  });
});
</script>

<template>
  <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="space-y-2">
        <Label>{{ t('schoolLetterNumbering.form.type') }}</Label>
        <Select :model-value="values.document_type" @update:model-value="(val) => { values.document_type = String(val) as LetterDocumentType; }">
          <SelectTrigger><SelectValue :placeholder="t('schoolLetterNumbering.form.typePlaceholder')" /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="type in LETTER_DOCUMENT_TYPES" :key="type" :value="type">{{ t(`schoolLetterNumbering.type.${type}`) }}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div class="space-y-2">
        <Label>{{ t('schoolLetterNumbering.form.name') }}</Label>
        <Input v-model="values.name" :placeholder="t('schoolLetterNumbering.form.namePlaceholder')" />
      </div>

      <div class="space-y-2 md:col-span-2">
        <Label>{{ t('schoolLetterNumbering.form.pattern') }}</Label>
        <Input v-model="values.format_pattern" :placeholder="t('schoolLetterNumbering.form.patternPlaceholder')" />
        <p class="text-xs text-slate-500">{{ t('schoolLetterNumbering.form.patternHint') }}</p>
      </div>

      <div class="md:col-span-2 space-y-2 rounded-md border bg-slate-50 p-4">
        <p class="text-sm font-semibold text-navy-internity">{{ t('schoolLetterNumbering.form.tokensTitle') }}</p>
        <dl class="grid grid-cols-1 gap-x-6 gap-y-1 text-xs md:grid-cols-2">
          <div v-for="item in LETTER_NUMBERING_TOKENS" :key="item.token" class="flex gap-2">
            <dt><code class="font-semibold text-slate-800">{{ tokenLabel(item.token) }}</code></dt>
            <dd class="text-slate-600">{{ t(`schoolLetterNumbering.tokens.${item.key}`) }}</dd>
          </div>
        </dl>
        <p class="text-xs text-slate-500">{{ t('schoolLetterNumbering.form.tokensCustom') }}</p>
      </div>

      <div class="space-y-2">
        <Label>{{ t('schoolLetterNumbering.form.resetPeriod') }}</Label>
        <Select :model-value="values.counter_reset_period" @update:model-value="(val) => { values.counter_reset_period = String(val) as CounterResetPeriod; }">
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="period in COUNTER_RESET_PERIODS" :key="period" :value="period">{{ t(`schoolLetterNumbering.resetPeriod.${period}`) }}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div class="space-y-2">
        <Label>{{ t('schoolLetterNumbering.form.status') }}</Label>
        <Select :model-value="values.is_active" @update:model-value="(val) => { values.is_active = val === 'inactive' ? 'inactive' : 'active'; }">
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="active">{{ t('schoolLetterNumbering.status.active') }}</SelectItem>
            <SelectItem value="inactive">{{ t('schoolLetterNumbering.status.inactive') }}</SelectItem>
          </SelectContent>
        </Select>
        <p class="text-xs text-slate-500">{{ t('schoolLetterNumbering.form.statusHint') }}</p>
      </div>

      <div class="space-y-2">
        <Label>{{ t('schoolLetterNumbering.form.currentCounter') }}</Label>
        <Input type="number" min="0" :model-value="values.current_counter" @update:model-value="(v) => { values.current_counter = (v === '' ? undefined : Number(v)) as number; }" />
        <p class="text-xs text-slate-500">{{ t('schoolLetterNumbering.form.counterHint') }}</p>
      </div>
    </div>

    <div v-if="canPreview" class="space-y-4 rounded-md border p-4">
      <h3 class="text-sm font-semibold text-navy-internity">{{ t('schoolLetterNumbering.form.previewTitle') }}</h3>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div class="space-y-2">
          <Label>{{ t('schoolLetterNumbering.form.previewDate') }}</Label>
          <DateInput :model-value="previewDate" @update:model-value="(v) => previewDate = v" />
        </div>
        <div class="space-y-2">
          <Label>{{ t('schoolLetterNumbering.form.previewResult') }}</Label>
          <p class="min-h-9 rounded-md border bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">{{ preview?.preview || '-' }}</p>
        </div>
      </div>

      <div v-if="(preview?.custom_variables ?? []).length > 0" class="space-y-2">
        <Label>{{ t('schoolLetterNumbering.form.customValues') }}</Label>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div v-for="variable in preview?.custom_variables" :key="variable" class="space-y-1">
            <p class="text-xs text-slate-500">{{ variable }}</p>
            <Input :model-value="customValues[variable] ?? ''" @update:model-value="(v) => customValues[variable] = String(v)" />
          </div>
        </div>
        <p v-if="(preview?.missing_variables ?? []).length > 0" class="text-xs text-amber-600">
          {{ t('schoolLetterNumbering.form.missingVariables', { variables: (preview?.missing_variables ?? []).join(', ') }) }}
        </p>
      </div>
    </div>

    <div class="pt-4 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'school.letter-numbering-formats' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ format ? t('schoolLetterNumbering.form.submitEdit') : t('schoolLetterNumbering.form.submitCreate') }}
      </Button>
    </div>
  </form>
</template>
