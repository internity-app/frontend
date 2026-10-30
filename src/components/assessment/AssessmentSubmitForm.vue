<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm, useFieldArray } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import AssessmentScoreEditor from '@/components/assessment/AssessmentScoreEditor.vue';
import { editableLeafIds, type ScoreMap } from '@/lib/assessment';
import { useAuthStore } from '@/stores/auth';
import { Loader2, Save, X } from 'lucide-vue-next';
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

const schema = computed(() => toTypedSchema(z.object({
  assessment_template_id: z.number({ message: t('assessment.validation.templateRequired') }).int().min(1, t('assessment.validation.templateRequired')),
  notes: z.string().max(1000, t('assessment.validation.notesMax', { max: 1000 })).nullable().optional()
    .transform((value) => (value && value.trim() !== '' ? value.trim() : null)),
  scores: z.array(z.object({
    component_id: z.number().int().min(1),
    score: z.number({ message: t('assessment.validation.scoreRequired') }).min(0, t('assessment.validation.scoreMin')).max(100, t('assessment.validation.scoreMax')),
  })).min(1, t('assessment.validation.scoresMin')),
})));

const { handleSubmit, setFieldValue, values } = useForm({
  validationSchema: schema,
  initialValues: { notes: null, scores: [] },
});
const { replace } = useFieldArray('scores');

const templates = computed(() => props.options?.templates ?? []);
const selectedTemplate = computed(() => templates.value.find((template) => template.id === values.assessment_template_id) ?? null);

/** Penempatan bertipe sekolah dinilai jurusan untuk semua komponen. */
const editableSides = computed<AssessorSide[]>(() =>
  props.side === 'company' ? ['company'] : props.options?.placement.placement_type === 'School' ? ['school', 'company'] : ['school']
);

watch(templates, (list) => {
  if (list.some((template) => template.id === values.assessment_template_id)) return;
  setFieldValue('assessment_template_id', list.length === 1 ? list[0].id : undefined);
}, { immediate: true });

watch(() => selectedTemplate.value?.id, () => {
  const template = selectedTemplate.value;
  replace(template ? editableLeafIds(template.components, editableSides.value).map((id) => ({ component_id: id, score: undefined })) : []);
}, { immediate: true });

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
    <div v-if="loading" class="flex flex-col items-center justify-center p-8 bg-slate-50 rounded-lg">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600 mb-2" />
      <p class="text-sm text-slate-500">{{ t('assessment.notice.loading') }}</p>
    </div>

    <p v-else-if="notice" class="text-center p-8 bg-amber-50 text-amber-800 rounded-lg">{{ notice }}</p>

    <template v-else-if="options">
      <FormField v-if="templates.length > 1" name="assessment_template_id">
        <FormItem>
          <FormLabel>{{ t('assessment.form.template') }}</FormLabel>
          <Select
            :model-value="values.assessment_template_id ? String(values.assessment_template_id) : undefined"
            @update:model-value="(value) => setFieldValue('assessment_template_id', Number(value))"
          >
            <FormControl>
              <SelectTrigger class="w-full"><SelectValue :placeholder="t('assessment.form.templatePlaceholder')" /></SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem v-for="template in templates" :key="template.id" :value="String(template.id)">
                {{ template.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      </FormField>

      <div v-if="selectedTemplate" class="space-y-6">
        <div>
          <h3 class="text-lg font-bold text-slate-800">{{ t('assessment.form.componentsTitle', { name: selectedTemplate.name }) }}</h3>
          <p class="text-sm text-slate-500">{{ t('assessment.form.fillRange') }}</p>
        </div>

        <div v-if="!selectedTemplate.can_submit" class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-amber-50 text-amber-800 rounded-lg">
          <p class="text-sm">{{ side === 'school' ? t('assessment.notice.sideDoneSchool') : t('assessment.notice.sideDoneCompany') }}</p>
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
        />

        <FormField v-if="selectedTemplate.can_submit" v-slot="{ componentField }" name="notes">
          <FormItem>
            <FormLabel>{{ t('assessment.form.notes') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('assessment.form.notesPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </template>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push(backUrl)">
        <X class="w-4 h-4" />
        {{ t('assessment.common.cancel') }}
      </Button>
      <Button v-if="placementSelected" type="submit" variant="navy" :disabled="pending || loading || !canFill">
        <Loader2 v-if="pending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ t('assessment.form.submit') }}
      </Button>
    </div>
  </form>
</template>
