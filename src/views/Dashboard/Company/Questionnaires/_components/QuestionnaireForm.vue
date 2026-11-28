<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { useAuthStore } from '@/lib/stores/auth';
import InfoNote from '@/components/shared/InfoNote.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import QuestionTypePicker from '@/components/shared/question/QuestionTypePicker.vue';
import QuestionOptionsEditor from '@/components/shared/question/QuestionOptionsEditor.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X, Plus, Trash2 } from '@lucide/vue';
import {
  QUESTIONNAIRE_QUESTION_TYPE_OPTIONS,
  type Questionnaire,
  type QuestionnairePayload,
  type QuestionnaireQuestionPayload,
  type QuestionnaireQuestionType,
} from '@/types/Company/Questionnaires/questionnaire';
import type { CompanyFilters } from '@/types/School/Companies/company';

const props = defineProps<{
  initial?: Questionnaire | null;
  isPending: boolean;
  submitLabel: string;
  omitUnchangedQuestions?: boolean;
  lockQuestions?: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: QuestionnairePayload): void;
}>();

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const isEdit = computed(() => !!props.initial);
const needsCompanyField = computed(() => !isEdit.value && !authStore.isCompanyUser);
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const { data: companiesData, isFetching: isFetchingCompanies } = needsCompanyField.value && authStore.hasPermission('companies:read') ? useCompanyOptionsQuery(companyFilters) : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

interface QuestionFormValue {
  question_text: string;
  type: QuestionnaireQuestionType;
  options: string[];
  is_required: boolean;
}

const cleanOptions = (options: string[]) => options.map((o) => o.trim()).filter((o) => o !== '');

const schema = computed(() => {
  const questionSchema = z
    .object({
      question_text: z.string({ error: t('companyAssessment.questionnaires.validation.questionRequired') }).trim().min(1, t('companyAssessment.questionnaires.validation.questionRequired')),
      type: z.enum(QUESTIONNAIRE_QUESTION_TYPE_OPTIONS, { error: (issue) => (issue.input === undefined ? t('companyAssessment.questionnaires.validation.typeRequired') : t('companyAssessment.questionnaires.validation.typeInvalid')) }),
      options: z.array(z.string()),
      is_required: z.boolean(),
    })
    .superRefine((q, ctx) => {
      if (q.type === 'Options') {
        const options = cleanOptions(q.options);
        if (options.length < 2) {
          ctx.addIssue({ code: 'custom', path: ['options'], message: t('companyAssessment.questionnaires.validation.optionsMin') });
        } else if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) {
          ctx.addIssue({ code: 'custom', path: ['options'], message: t('companyAssessment.questionnaires.validation.optionsUnique') });
        }
      }
    });

  return z
      .object({
        company_id: z.number().nullable().optional(),
        title: z.string({ error: t('companyAssessment.questionnaires.validation.titleRequired') }).trim().min(1, t('companyAssessment.questionnaires.validation.titleRequired')).max(200, t('companyAssessment.questionnaires.validation.titleMax')),
        is_active: z.boolean(),
        questions: z.array(questionSchema),
      })
      .superRefine((data, ctx) => {
        if (needsCompanyField.value && !data.company_id) {
          ctx.addIssue({ code: 'custom', path: ['company_id'], message: t('companyAssessment.questionnaires.validation.companyRequired') });
        }
      });
});

const emptyQuestion = (): QuestionFormValue => ({
  question_text: '',
  type: 'Essay',
  options: [],
  is_required: true,
});

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
  initialValues: {
    company_id: null as number | null,
    title: '',
    is_active: true,
    questions: [] as QuestionFormValue[],
  },
});

const toFormQuestions = (questionnaire: Questionnaire): QuestionFormValue[] =>
  (questionnaire.questions ?? []).map((q) => ({
    question_text: q.question,
    type: q.question_type,
    options: q.options ?? [],
    is_required: q.is_required,
  }));

const toQuestionPayload = (q: QuestionFormValue): QuestionnaireQuestionPayload => ({
  question_text: q.question_text.trim(),
  type: q.type,
  options: q.type === 'Options' ? cleanOptions(q.options) : null,
  is_required: q.is_required,
});

watch(
  () => props.initial,
  (questionnaire) => {
    if (!questionnaire) return;
    resetForm({
      values: {
        company_id: questionnaire.company_id,
        title: questionnaire.title,
        is_active: questionnaire.is_active,
        questions: toFormQuestions(questionnaire),
      },
    });
  },
  { immediate: true },
);

const onSubmit = handleSubmit((formValues) => {
  const questions = formValues.questions.map(toQuestionPayload);
  const payload: QuestionnairePayload = {
    title: formValues.title.trim(),
    is_active: formValues.is_active,
  };

  if (needsCompanyField.value && formValues.company_id) {
    payload.company_id = formValues.company_id;
  }

  const initialQuestions = props.initial ? toFormQuestions(props.initial).map(toQuestionPayload) : null;
  const unchanged = initialQuestions !== null && JSON.stringify(initialQuestions) === JSON.stringify(questions);
  if (props.lockQuestions) {
    emit('submit', payload);
    return;
  }
  if (questions.length > 0 && !(props.omitUnchangedQuestions && unchanged)) {
    payload.questions = questions;
  } else if (questions.length === 0 && initialQuestions !== null && initialQuestions.length > 0) {
    payload.questions = [];
  }

  emit('submit', payload);
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('companyAssessment.questionnaires.form.info') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div v-if="needsCompanyField" class="space-y-2 md:col-span-2">
          <Label>{{ t('companyAssessment.questionnaires.form.company') }}</Label>
          <AsyncSelect
            v-model:search="companySearch"
            :model-value="values.company_id ?? null"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('companyAssessment.questionnaires.form.companyPlaceholder')"
            clearable
            @update:model-value="(val) => (values.company_id = val === null ? null : Number(val))"
          />
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('companyAssessment.questionnaires.form.titleLabel') }}</Label>
          <Input v-model="values.title" class="w-full" :placeholder="t('companyAssessment.questionnaires.form.titlePlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('companyAssessment.questionnaires.form.status') }}</Label>
          <Select
            :model-value="values.is_active === false ? 'inactive' : 'active'"
            @update:model-value="(val) => (values.is_active = val === 'active')"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyAssessment.questionnaires.form.statusPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="active">{{ t('companyAssessment.questionnaires.form.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('companyAssessment.questionnaires.form.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
          <p class="text-xs text-slate-500">{{ t('companyAssessment.questionnaires.form.statusHint') }}</p>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="flex items-center justify-between gap-4">
        <h3 class="text-lg font-bold text-navy-internity">{{ t('companyAssessment.questionnaires.form.questionsTitle') }}</h3>
        <Button v-if="!lockQuestions" type="button" variant="outline" @click="values.questions.push(emptyQuestion())">
          <Plus class="w-4 h-4 mr-2" /> {{ t('companyAssessment.questionnaires.form.addQuestion') }}
        </Button>
      </div>

      <template v-if="lockQuestions">
        <InfoNote variant="warning">{{ t('companyAssessment.questionnaires.form.questionsLocked') }}</InfoNote>
        <div v-for="(question, index) in values.questions" :key="index" class="rounded-md border border-slate-200 p-4 space-y-1">
          <p class="text-xs font-bold text-slate-500">{{ t('companyAssessment.questionnaires.form.questionNumber', { number: index + 1 }) }}</p>
          <p class="text-sm text-slate-700">{{ question.question_text }}</p>
        </div>
      </template>

      <p v-else-if="values.questions.length === 0" class="text-sm text-slate-500 text-center py-4 border rounded-md">
        {{ t('companyAssessment.questionnaires.form.noQuestions') }}
      </p>

      <div
        v-for="(question, index) in (lockQuestions ? [] : values.questions)"
        :key="index"
        class="rounded-md border border-slate-200 p-4 space-y-4"
      >
        <div class="flex items-center justify-between gap-4">
          <p class="text-sm font-bold text-slate-700">{{ t('companyAssessment.questionnaires.form.questionNumber', { number: index + 1 }) }}</p>
          <Button type="button" variant="destructive" size="icon" :title="t('companyAssessment.questionnaires.form.removeQuestion')" @click="values.questions.splice(index, 1)">
            <Trash2 class="w-4 h-4" />
          </Button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-2 md:col-span-2">
            <Label>{{ t('companyAssessment.questionnaires.form.questionText') }}</Label>
            <Input v-model="question.question_text" class="w-full" :placeholder="t('companyAssessment.questionnaires.form.questionPlaceholder')" />
          </div>

          <div class="space-y-2 md:col-span-2">
            <Label>{{ t('companyAssessment.questionnaires.form.answerType') }}</Label>
            <QuestionTypePicker
              :model-value="question.type"
              @update:model-value="(val) => (question.type = String(val) as QuestionnaireQuestionType)"
            />
          </div>

          <div class="space-y-2">
            <Label>{{ t('companyAssessment.questionnaires.form.requiredLabel') }}</Label>
            <Select
              :model-value="question.is_required === false ? 'optional' : 'required'"
              @update:model-value="(val) => (question.is_required = val === 'required')"
            >
              <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyAssessment.questionnaires.form.requiredPlaceholder')" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="required">{{ t('companyAssessment.questionnaires.form.requiredOption') }}</SelectItem>
                <SelectItem value="optional">{{ t('companyAssessment.questionnaires.form.optionalOption') }}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div v-if="question.type === 'Options'" class="space-y-2 md:col-span-2">
            <Label>{{ t('companyAssessment.questionnaires.form.answerOptions') }}</Label>
            <QuestionOptionsEditor v-model="question.options" />
            <p class="text-xs text-slate-500">{{ t('companyAssessment.questionnaires.form.optionsHint') }}</p>
          </div>

          <p v-else-if="question.type === 'Scale'" class="md:col-span-2 text-xs text-slate-500">
            {{ t('companyAssessment.questionnaires.form.scaleHint') }}
          </p>
          <p v-else class="md:col-span-2 text-xs text-slate-500">
            {{ t('companyAssessment.questionnaires.form.essayHint') }}
          </p>
        </div>
      </div>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'company.questionnaires' })">
        <X class="w-4 h-4 mr-2" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 mr-2" />
        {{ submitLabel }}
      </Button>
    </div>
  </form>
</template>
