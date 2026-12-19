<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { numericInput } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AssessmentScoreEditor from '@/components/shared/assessment/AssessmentScoreEditor.vue';
import { editableLeafIds, type ScoreMap } from '@/lib/domain/assessment';
import { useAuthStore } from '@/lib/stores/auth';
import { AlertTriangle, ClipboardList, Loader2, NotebookPen, Save, X } from '@lucide/vue';
import type { AssessorSide } from '@/types/School/AssessmentTemplates/assessmentTemplate';
import type { AssessmentFormOptions, AssessmentScoreInput } from '@/types/School/Assessments/assessment';

const props = defineProps<{
  side: AssessorSide;
  placementSelected: boolean;
  options?: AssessmentFormOptions;
  loading: boolean;
  pending: boolean;
  backUrl: string;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: { assessment_template_id: number; scores: AssessmentScoreInput[]; notes: string | null }): void;
}>();

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const schema = computed(() => z.object({
  assessment_template_id: z.number({ message: t('assessment.validation.templateRequired') }).int().min(1, t('assessment.validation.templateRequired')),
  notes: z.string().max(1000, t('assessment.validation.notesMax', { max: 1000 })).nullable().optional()
    .transform((value) => (value && value.trim() !== '' ? value.trim() : null)),
  scores: z.array(z.object({
    component_id: z.number().int().min(1),
    score: numericInput(z.number({ message: t('assessment.validation.scoreRequired') }).min(0, t('assessment.validation.scoreMin')).max(100, t('assessment.validation.scoreMax'))),
  })).min(1, t('assessment.validation.scoresMin')),
}));

const { handleSubmit, setValues, values } = useZodForm({
  schema,
  initialValues: { notes: null, scores: [] },
});

const templates = computed(() => props.options?.templates ?? []);
const selectedTemplate = computed(() => templates.value.find((template) => template.id === values.assessment_template_id) ?? null);

const editableSides = computed<AssessorSide[]>(() =>
  props.side === 'company' ? ['company'] : props.options?.placement.placement_type === 'School' ? ['school', 'company'] : ['school'],
);

watch(templates, (list) => {
  if (list.some((template) => template.id === values.assessment_template_id)) return;
  setValues({ assessment_template_id: list.length === 1 ? list[0].id : undefined });
}, { immediate: true });

watch(() => selectedTemplate.value?.id, () => {
  const template = selectedTemplate.value;
  setValues({
    scores: template ? editableLeafIds(template.components, editableSides.value).map((id) => ({ component_id: id, score: undefined })) : [],
  });
}, { immediate: true });

const updateScore = (componentId: number, score: number | undefined) => {
  const entry = (values.scores ?? []).find((item) => item.component_id === componentId);
  if (entry) entry.score = score as number;
};

const entered = computed<ScoreMap>(() => Object.fromEntries((values.scores ?? []).map((item) => [item.component_id, item.score])));
const stored = computed<ScoreMap>(() => Object.fromEntries((selectedTemplate.value?.scores ?? []).map((item) => [item.component_id, item.score])));

const notice = computed(() => {
  const placement = props.options?.placement;
  if (!placement) return null;
  if (!placement.period_ended) return t('assessment.notice.periodNotEnded');
  if (placement.is_locked) return t('assessment.notice.locked');
  if (templates.value.length === 0) return t('assessment.notice.noTemplate');
  return null;
});

const canFill = computed(() => !notice.value && selectedTemplate.value?.can_submit === true);
const canCorrect = computed(() => props.side === 'school' && authStore.hasPermission('school-assessments:update') && !!selectedTemplate.value?.assessment_id);

const onSubmit = handleSubmit((formValues) => {
  emit('submit', {
    assessment_template_id: formValues.assessment_template_id,
    scores: formValues.scores,
    notes: formValues.notes ?? null,
  });
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div v-if="loading" class="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 shadow-sm">
      <Loader2 class="mb-2 size-8 animate-spin text-teal-internity" />
      <p class="text-sm font-medium text-slate-500">{{ t('assessment.notice.loading') }}</p>
    </div>

    <div
      v-else-if="notice"
      class="flex flex-col items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center text-amber-800"
    >
      <AlertTriangle class="size-7 text-amber-600" />
      <p class="max-w-md text-sm font-medium">{{ notice }}</p>
    </div>

    <template v-else-if="options">
      <section v-if="templates.length > 1" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="space-y-2">
          <Label class="text-sm font-semibold text-navy-internity">{{ t('assessment.form.template') }}</Label>
          <Select
            :model-value="values.assessment_template_id ? String(values.assessment_template_id) : undefined"
            @update:model-value="(value) => (values.assessment_template_id = Number(value))"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('assessment.form.templatePlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="template in templates" :key="template.id" :value="String(template.id)">
                {{ template.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>

      <section v-if="selectedTemplate" class="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div class="flex items-start gap-3 border-b border-slate-100 pb-4">
          <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-soft-internity text-teal-internity">
            <ClipboardList class="size-5" />
          </span>
          <div>
            <h3 class="text-base font-bold text-navy-internity md:text-lg">
              {{ t('assessment.form.componentsTitle', { name: selectedTemplate.name }) }}
            </h3>
            <p class="text-xs text-slate-500 md:text-sm">{{ t('assessment.form.fillRange') }}</p>
          </div>
        </div>

        <div
          v-if="!selectedTemplate.can_submit"
          class="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <p class="text-sm font-medium">{{ side === 'school' ? t('assessment.notice.sideDoneSchool') : t('assessment.notice.sideDoneCompany') }}</p>
          <Button
            v-if="canCorrect"
            type="button"
            variant="outline"
            @click="router.push({ name: 'school.assessments.edit', params: { id: selectedTemplate.assessment_id } })"
          >
            {{ t('assessment.notice.goCorrect') }}
          </Button>
        </div>

        <AssessmentScoreEditor
          :components="selectedTemplate.components"
          :editable-sides="selectedTemplate.can_submit ? editableSides : []"
          :entered="entered"
          :stored="stored"
          @update-score="updateScore"
        />

        <div v-if="selectedTemplate.can_submit" class="space-y-2 border-t border-slate-100 pt-5">
          <Label class="flex items-center gap-1.5 text-sm font-semibold text-navy-internity">
            <NotebookPen class="size-4 text-teal-internity" />
            {{ t('assessment.form.notes') }}
          </Label>
          <Textarea v-model="values.notes" rows="3" :placeholder="t('assessment.form.notesPlaceholder')" />
        </div>
      </section>
    </template>

    <div class="flex justify-end gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <Button type="button" variant="outline" @click="router.push(backUrl)">
        <X class="size-4" />
        {{ t('assessment.common.cancel') }}
      </Button>
      <Button v-if="placementSelected" type="submit" variant="navy" :disabled="pending || loading || !canFill">
        <Loader2 v-if="pending" class="size-4 animate-spin" />
        <Save v-else class="size-4" />
        {{ t('assessment.form.submit') }}
      </Button>
    </div>
  </form>
</template>
