<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { numericInput } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, X } from '@lucide/vue';
import type { GradeRule, GradeRulePayload } from '@/types/School/GradeRules/gradeRule';

const props = defineProps<{
  rule?: GradeRule | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: GradeRulePayload): void;
}>();

const { t } = useI18n();
const router = useRouter();
const isEdit = computed(() => !!props.rule);

const schema = computed(() => z.object({
  predicate: z.string({ error: t('schoolAcademic.gradeRules.validation.predicateRequired') }).trim().min(1, t('schoolAcademic.gradeRules.validation.predicateRequired')).max(50, t('schoolAcademic.gradeRules.validation.predicateMax')),
  min_score: numericInput(z.number({
    error: (issue) => (issue.input === undefined
      ? t('schoolAcademic.gradeRules.validation.minScoreRequired')
      : t('schoolAcademic.gradeRules.validation.minScoreNumber')),
  }).min(0, t('schoolAcademic.gradeRules.validation.min0')).max(100, t('schoolAcademic.gradeRules.validation.max100'))),
  max_score: numericInput(z.number({
    error: (issue) => (issue.input === undefined
      ? t('schoolAcademic.gradeRules.validation.maxScoreRequired')
      : t('schoolAcademic.gradeRules.validation.maxScoreNumber')),
  }).min(0, t('schoolAcademic.gradeRules.validation.min0')).max(100, t('schoolAcademic.gradeRules.validation.max100'))),
  description: z.string().max(255, t('schoolAcademic.gradeRules.validation.descriptionMax')).nullable().optional()
    .transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
}).refine(data => data.max_score >= data.min_score, {
  message: t('schoolAcademic.gradeRules.validation.maxGteMin'),
  path: ['max_score']
}));

const r = props.rule;

const { handleSubmit, values } = useZodForm<GradeRulePayload>({
  schema,
  initialValues: {
    predicate: r?.predicate ?? '',
    min_score: r?.min_score ?? 0,
    max_score: r?.max_score ?? 100,
    description: r?.description || null
  }
});

const onSubmit = handleSubmit((formValues) => {
  emit('submit', formValues);
});
</script>

<template>
  <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="space-y-2 md:col-span-2">
        <Label>{{ t('schoolAcademic.gradeRules.form.predicate') }}</Label>
        <Input
          :model-value="values.predicate ?? ''"
          :placeholder="t('schoolAcademic.gradeRules.form.predicatePlaceholder')"
          @update:model-value="(val) => (values.predicate = String(val ?? ''))"
        />
      </div>

      <div class="space-y-2">
        <Label>{{ t('schoolAcademic.gradeRules.form.minScore') }}</Label>
        <Input
          type="number"
          min="0"
          max="100"
          step="0.01"
          :model-value="values.min_score ?? ''"
          @update:model-value="(val) => (values.min_score = val === '' ? (undefined as unknown as number) : Number(val))"
        />
      </div>

      <div class="space-y-2">
        <Label>{{ t('schoolAcademic.gradeRules.form.maxScore') }}</Label>
        <Input
          type="number"
          min="0"
          max="100"
          step="0.01"
          :model-value="values.max_score ?? ''"
          @update:model-value="(val) => (values.max_score = val === '' ? (undefined as unknown as number) : Number(val))"
        />
        <p class="text-xs text-slate-500">{{ t('schoolAcademic.gradeRules.form.maxScoreHint') }}</p>
      </div>

      <div class="space-y-2 md:col-span-2">
        <Label>{{ t('schoolAcademic.gradeRules.form.description') }}</Label>
        <Input
          :model-value="values.description ?? ''"
          :placeholder="t('schoolAcademic.gradeRules.form.descriptionPlaceholder')"
          @update:model-value="(val) => (values.description = String(val ?? ''))"
        />
      </div>
    </div>

    <div class="pt-4 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push('/dashboard/school/grade-rules')">
        <X class="w-4 h-4 " />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 " />
        {{ isEdit ? t('schoolAcademic.gradeRules.edit.submit') : t('schoolAcademic.gradeRules.create.submit') }}
      </Button>
    </div>
  </form>
</template>
