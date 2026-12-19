<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { optionalNumericInput } from '@/lib/utils';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import AssessmentScoreEditor from '@/components/shared/assessment/AssessmentScoreEditor.vue';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DetailEmptyState } from '@/components/ui/detail';
import InfoNote from '@/components/shared/InfoNote.vue';
import { useAssessmentDetailQuery } from '@/hooks/School/Assessments/assessment.queries';
import { useCorrectAssessmentMutation } from '@/hooks/School/Assessments/assessment.mutations';
import { editableLeafIds, type ScoreMap } from '@/lib/domain/assessment';
import { ClipboardCheck, Loader2, Save, X } from '@lucide/vue';
import type { AssessorSide } from '@/types/School/AssessmentTemplates/assessmentTemplate';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();

const assessmentId = computed(() => Number(route.params.id));
const { data, isLoading } = useAssessmentDetailQuery(assessmentId);
const detail = computed(() => data.value?.data ?? null);
const isLocked = computed(() => Boolean(detail.value?.is_locked));

const components = computed(() => detail.value?.assessment_template?.components ?? []);
const sides: AssessorSide[] = ['school', 'company'];
const leafIds = computed(() => editableLeafIds(components.value, sides));

const requiredIds = computed(() => {
  const isSchoolPlacement = detail.value?.internship_placement?.placement_type === 'School';
  return new Set(editableLeafIds(components.value, isSchoolPlacement ? sides : ['school']));
});

const scoreRows = computed(() => new Map((detail.value?.scores ?? []).map((row) => [row.component_id, row])));
const unscoredCompanyIds = computed(() => leafIds.value.filter((id) => !requiredIds.value.has(id) && !scoreRows.value.has(id)));
const initialScore = (id: number): number | undefined => {
  const row = scoreRows.value.get(id);
  if (!row) return undefined;
  return requiredIds.value.has(id) ? row.score : row.adjusted_score ?? undefined;
};

const schema = computed(() => z.object({
  school_notes: z.string().max(1000, t('assessment.validation.notesMax', { max: 1000 })).nullable().optional()
    .transform((value) => (value && value.trim() !== '' ? value.trim() : null)),
  scores: z.array(z.object({
    component_id: z.number().int().min(1),
    score: optionalNumericInput(z.number({ message: t('assessment.validation.scoreNumber') }).min(0, t('assessment.validation.scoreMin')).max(100, t('assessment.validation.scoreMax'))),
  })),
}).superRefine((value, ctx) => {
  value.scores.forEach((item, index) => {
    if (item.score === undefined && requiredIds.value.has(item.component_id)) {
      ctx.addIssue({ code: 'custom', path: ['scores', index, 'score'], message: t('assessment.validation.scoreRequired') });
    }
  });
}));

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
  initialValues: { school_notes: null, scores: [] },
});

watch(detail, (item) => {
  if (!item) return;
  resetForm({
    values: {
      school_notes: item.school_notes,
      scores: leafIds.value.map((id) => ({ component_id: id, score: initialScore(id) })),
    },
  });
}, { immediate: true });

const updateScore = (componentId: number, score: number | undefined) => {
  const entry = (values.scores ?? []).find((item) => item.component_id === componentId);
  if (entry) entry.score = score;
};

const entered = computed<ScoreMap>(() => Object.fromEntries((values.scores ?? []).map((item) => [item.component_id, item.score])));
const stored = computed<ScoreMap>(() => Object.fromEntries(
  (detail.value?.scores ?? [])
    .filter((row) => !requiredIds.value.has(row.component_id))
    .map((row) => [row.component_id, row.original_score ?? row.score])
));

const { mutate: correctAssessment, isPending } = useCorrectAssessmentMutation();

const onSubmit = handleSubmit((formValues) => {
  const scores = formValues.scores
    .filter((item): item is { component_id: number; score: number } => item.score !== undefined)
    .map((item) => ({ component_id: item.component_id, score: item.score }));

  correctAssessment({
    id: assessmentId.value,
    payload: { scores, school_notes: formValues.school_notes ?? null },
  }, {
    onSuccess: () => router.push({ name: 'school.assessments' }),
  });
});

const hasChanges = computed(() =>
  (values.scores ?? []).some((item) => item.score !== undefined && item.score !== initialScore(item.component_id))
  || (values.school_notes ?? '') !== (detail.value?.school_notes ?? '')
);
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('assessment.school.edit.title')"
      :subtitle="t('assessment.school.edit.subtitle')"
      backUrl="/dashboard/school/assessments"
      :icon="ClipboardCheck"
    />

    <div v-if="isLoading" class="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <form v-else-if="detail" class="space-y-6" @submit.prevent="onSubmit">
      <section class="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between md:p-6">
        <div>
          <h3 class="text-base font-bold text-navy-internity md:text-lg">{{ detail.internship_placement?.student?.full_name || '-' }}</h3>
          <p class="mt-0.5 text-xs text-slate-500">{{ t('assessment.detail.nis', { value: detail.internship_placement?.student?.student_number || '-' }) }}</p>
        </div>
        <div class="rounded-xl bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-600">
          {{ t('assessment.detail.template', { value: detail.assessment_template?.name || '-' }) }}
        </div>
      </section>

      <InfoNote v-if="isLocked" variant="warning">
        {{ t('assessment.notice.locked') }}
      </InfoNote>

      <InfoNote v-else>
        {{ t('assessment.school.edit.hint') }}
      </InfoNote>

      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <fieldset :disabled="isLocked" class="space-y-6 disabled:opacity-75">
          <AssessmentScoreEditor
            :components="components"
            :editable-sides="sides"
            :entered="entered"
            :stored="stored"
            :locked-ids="unscoredCompanyIds"
            show-original
            @update-score="updateScore"
          />

          <div class="space-y-2 border-t border-slate-100 pt-5">
            <Label class="text-sm font-semibold text-navy-internity">{{ t('assessment.form.notes') }}</Label>
            <Textarea v-model="values.school_notes" rows="3" :placeholder="t('assessment.form.notesPlaceholder')" />
          </div>
        </fieldset>
      </section>

      <div class="flex justify-end gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/assessments')">
          <X class="w-4 h-4" />
          {{ t('assessment.common.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isLocked || isPending || !hasChanges">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ t('assessment.school.edit.submit') }}
        </Button>
      </div>
    </form>

    <DetailEmptyState
      v-else
      :icon="ClipboardCheck"
      :title="t('assessment.school.edit.notFoundTitle')"
      :description="t('assessment.school.edit.notFoundDescription')"
    />
  </div>
</template>
