<script setup lang="ts">
import { watch, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { numericInput } from '@/lib/utils';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useGradeRuleDetailQuery } from '@/hooks/School/GradeRules/gradeRule.queries';
import { useUpdateGradeRuleMutation } from '@/hooks/School/GradeRules/gradeRule.mutations';
import { FileSignature, Loader2, Save, X } from '@lucide/vue';
import type { GradeRulePayload } from '@/types/School/GradeRules/gradeRule';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const ruleId = computed(() => Number(route.params.id));

const schema = computed(() => z.object({
  predicate: z.string({ required_error: t('schoolAcademic.gradeRules.validation.predicateRequired') }).trim().min(1, t('schoolAcademic.gradeRules.validation.predicateRequired')).max(50, t('schoolAcademic.gradeRules.validation.predicateMax')),
  min_score: numericInput(z.number({ required_error: t('schoolAcademic.gradeRules.validation.minScoreRequired'), invalid_type_error: t('schoolAcademic.gradeRules.validation.minScoreNumber') }).min(0, t('schoolAcademic.gradeRules.validation.min0')).max(100, t('schoolAcademic.gradeRules.validation.max100'))),
  max_score: numericInput(z.number({ required_error: t('schoolAcademic.gradeRules.validation.maxScoreRequired'), invalid_type_error: t('schoolAcademic.gradeRules.validation.maxScoreNumber') }).min(0, t('schoolAcademic.gradeRules.validation.min0')).max(100, t('schoolAcademic.gradeRules.validation.max100'))),
  description: z.string().max(255, t('schoolAcademic.gradeRules.validation.descriptionMax')).nullable().optional()
    .transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
}).refine(data => data.max_score >= data.min_score, {
  message: t('schoolAcademic.gradeRules.validation.maxGteMin'),
  path: ['max_score']
}));

const { handleSubmit, resetForm } = useForm<GradeRulePayload>({
  validationSchema: schema,
});

const { data: detailData, isLoading } = useGradeRuleDetailQuery(ruleId);
const { mutate: updateGradeRule, isPending } = useUpdateGradeRuleMutation();

watch(detailData, (newVal) => {
  if (newVal?.data) {
    resetForm({
      values: {
        predicate: newVal.data.predicate,
        min_score: newVal.data.min_score,
        max_score: newVal.data.max_score,
        description: newVal.data.description || null,
      }
    });
  }
}, { immediate: true });

const onSubmit = handleSubmit((formValues) => {
  updateGradeRule({ id: ruleId.value, payload: formValues }, {
    onSuccess: () => {
      router.push({ name: 'school.grade-rules' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolAcademic.gradeRules.edit.title')"
      :subtitle="t('schoolAcademic.gradeRules.edit.subtitle')"
      backUrl="/dashboard/school/grade-rules"
      :icon="FileSignature"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="predicate">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolAcademic.gradeRules.form.predicate') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolAcademic.gradeRules.form.predicatePlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="min_score">
          <FormItem>
            <FormLabel>{{ t('schoolAcademic.gradeRules.form.minScore') }}</FormLabel>
            <FormControl>
              <Input type="number" min="0" max="100" v-bind="componentField" @update:model-value="(v) => componentField.onInput(Number(v))" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="max_score">
          <FormItem>
            <FormLabel>{{ t('schoolAcademic.gradeRules.form.maxScore') }}</FormLabel>
            <FormControl>
              <Input type="number" min="0" max="100" v-bind="componentField" @update:model-value="(v) => componentField.onInput(Number(v))" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="description">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolAcademic.gradeRules.form.description') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolAcademic.gradeRules.form.descriptionPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/grade-rules')">
          <X class="w-4 h-4 " />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          {{ t('schoolAcademic.gradeRules.edit.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
