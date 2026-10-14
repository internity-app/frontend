<script setup lang="ts">
import { watch, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm, useFieldArray } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import ScoreFields, { type ScoreFieldMeta } from './_components/ScoreFields.vue';
import { useSubmitCompanyAssessmentMutation } from '@/hooks/Company/Assessments/assessment.mutations';
import { useCompanyAssessmentDetailQuery } from '@/hooks/Company/Assessments/assessment.queries';
import { ClipboardCheck, Loader2, Save, X } from 'lucide-vue-next';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const assessmentId = computed(() => Number(route.params.id));

const optionalText = (max: number, message: string) => z.string().max(max, message).nullable().optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : null));

const schema = computed(() => toTypedSchema(z.object({
  internship_placement_id: z.number().int().min(1),
  company_assessment_template_id: z.number({ required_error: t('companyAssessment.assessments.validation.templateMissing'), invalid_type_error: t('companyAssessment.assessments.validation.templateMissing') }).int().min(1),
  notes: optionalText(1000, t('companyAssessment.assessments.validation.notesMax', { max: 1000 })),
  scores: z.array(z.object({
    template_item_id: z.number().int().min(1),
    score: z.number({ required_error: t('companyAssessment.assessments.validation.scoreRequired'), invalid_type_error: t('companyAssessment.assessments.validation.scoreNumber') }).min(0, t('companyAssessment.assessments.validation.scoreMin')).max(100, t('companyAssessment.assessments.validation.scoreMax'))
  })).min(1, t('companyAssessment.assessments.validation.scoresMin'))
})));

const { handleSubmit, resetForm, values, errors } = useForm({
  validationSchema: schema,
});

const { fields } = useFieldArray('scores');

const { data: detailData, isLoading: isLoadingDetail } = useCompanyAssessmentDetailQuery(assessmentId);
const { mutate: submitAssessment, isPending } = useSubmitCompanyAssessmentMutation();

const detail = computed(() => detailData.value?.data ?? null);
const studentName = computed(() => detail.value?.internship_placement?.student?.full_name || '-');
const studentNumber = computed(() => detail.value?.internship_placement?.student?.student_number || '-');

watch(detailData, (newVal) => {
  if (newVal?.data && newVal.data.company_assessment_template_id) {
    const d = newVal.data;
    resetForm({
      values: {
        internship_placement_id: d.internship_placement_id,
        company_assessment_template_id: d.company_assessment_template_id as number,
        notes: d.notes,
        scores: (d.scores || []).map((s) => ({
          template_item_id: s.company_assessment_template_item_id,
          score: Number(s.score)
        }))
      }
    });
  }
}, { immediate: true });

const fieldMeta = computed<ScoreFieldMeta[]>(() => fields.value.map((field, index) => ({
  key: field.key,
  name: detail.value?.scores?.[index]?.component_name ?? '-',
  weight: detail.value?.scores?.[index]?.weight ?? null
})));

const totalPreview = computed(() => {
  return (values.scores ?? []).reduce((sum, s, index) => {
    const weight = detail.value?.scores?.[index]?.weight ?? 0;
    const score = typeof s?.score === 'number' ? s.score : 0;
    return sum + score * (weight / 100);
  }, 0);
});

const onSubmit = handleSubmit((formValues) => {
  submitAssessment(formValues, {
    onSuccess: () => {
      router.push({ name: 'company.assessments' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyAssessment.assessments.update.title')"
      :subtitle="t('companyAssessment.assessments.update.subtitle')"
      backUrl="/dashboard/company/assessments"
      :icon="ClipboardCheck"
    />

    <div v-if="isLoadingDetail" class="flex items-center justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else-if="detail" @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-8">
      <div class="flex flex-col pb-6 border-b border-slate-100">
        <span class="font-bold text-navy-internity">{{ studentName }}</span>
        <span class="text-xs text-slate-500">{{ t('companyAssessment.assessments.update.studentInfo', { nis: studentNumber, template: detail.company_assessment_template?.name || '-' }) }}</span>
      </div>

      <ScoreFields :items="fieldMeta" :total="totalPreview" :scores-error="errors.scores" />

      <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
        <Button type="button" variant="outline" @click="router.push({ name: 'company.assessments' })">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ t('companyAssessment.assessments.update.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
