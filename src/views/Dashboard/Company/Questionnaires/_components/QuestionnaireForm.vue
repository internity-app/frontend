<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm, useFieldArray } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import QuestionTypePicker from '@/components/ui/question/QuestionTypePicker.vue';
import QuestionOptionsEditor from '@/components/ui/question/QuestionOptionsEditor.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X, Plus, Trash2 } from 'lucide-vue-next';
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
  /**
   * Backend menolak perubahan pertanyaan bila kuesioner sudah memiliki respon,
   * sehingga pada mode edit pertanyaan hanya dikirim jika benar-benar berubah.
   */
  omitUnchangedQuestions?: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: QuestionnairePayload): void;
}>();

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const isEdit = computed(() => !!props.initial);
const needsCompanyField = computed(() => !isEdit.value && !authStore.isCompanyUser);
const canListCompanies = computed(() => needsCompanyField.value && authStore.hasPermission('companies:read'));
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const { data: companiesData, isFetching: isFetchingCompanies } = useCompanyOptionsQuery(companyFilters, canListCompanies);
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
      question_text: z.string({ required_error: t('companyAssessment.questionnaires.validation.questionRequired') }).trim().min(1, t('companyAssessment.questionnaires.validation.questionRequired')),
      type: z.enum(QUESTIONNAIRE_QUESTION_TYPE_OPTIONS, { required_error: t('companyAssessment.questionnaires.validation.typeRequired'), invalid_type_error: t('companyAssessment.questionnaires.validation.typeInvalid') }),
      options: z.array(z.string()),
      is_required: z.boolean(),
    })
    .superRefine((q, ctx) => {
      if (q.type === 'Options') {
        const options = cleanOptions(q.options);
        if (options.length < 2) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['options'], message: t('companyAssessment.questionnaires.validation.optionsMin') });
        } else if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['options'], message: t('companyAssessment.questionnaires.validation.optionsUnique') });
        }
      }
    });

  return toTypedSchema(
    z
      .object({
        company_id: z.number().nullable().optional(),
        title: z.string({ required_error: t('companyAssessment.questionnaires.validation.titleRequired') }).trim().min(1, t('companyAssessment.questionnaires.validation.titleRequired')).max(200, t('companyAssessment.questionnaires.validation.titleMax')),
        is_active: z.boolean(),
        questions: z.array(questionSchema),
      })
      .superRefine((data, ctx) => {
        if (needsCompanyField.value && !data.company_id) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['company_id'], message: t('companyAssessment.questionnaires.validation.companyRequired') });
        }
      }),
  );
});

const emptyQuestion = (): QuestionFormValue => ({
  question_text: '',
  type: 'Essay',
  options: [],
  is_required: true,
});

const { handleSubmit, setFieldValue, resetForm, values } = useForm({
  validationSchema: schema,
  initialValues: {
    company_id: null as number | null,
    title: '',
    is_active: true,
    questions: [emptyQuestion()],
  },
});

const { fields, push, remove, update } = useFieldArray<QuestionFormValue>('questions');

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
    const questions = toFormQuestions(questionnaire);
    resetForm({
      values: {
        company_id: questionnaire.company_id,
        title: questionnaire.title,
        is_active: questionnaire.is_active,
        questions: questions.length ? questions : [emptyQuestion()],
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
  if (questions.length > 0 && !(props.omitUnchangedQuestions && unchanged)) {
    payload.questions = questions;
  } else if (questions.length === 0 && initialQuestions !== null && initialQuestions.length > 0) {
    /**
     * Saat pertanyaan dikosongkan di mode edit, [] harus dikirim agar backend menghapusnya;
     * tanpa field ini backend menganggap pertanyaan tidak diubah.
     */
    payload.questions = [];
  }

  emit('submit', payload);
});

const updateQuestion = (index: number, changes: Partial<QuestionFormValue>) => {
  const current = fields.value[index]?.value;
  if (current) update(index, { ...current, ...changes });
};

const handleTypeChange = (index: number, value: unknown) => {
  updateQuestion(index, { type: String(value) as QuestionnaireQuestionType });
};

const handleRequiredChange = (index: number, value: unknown) => {
  updateQuestion(index, { is_required: value === 'required' });
};
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('companyAssessment.questionnaires.form.info') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-if="needsCompanyField" name="company_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('companyAssessment.questionnaires.form.company') }}</FormLabel>
            <FormControl v-if="canListCompanies">
              <AsyncSelect
                v-model:search="companySearch"
                :model-value="values.company_id ?? null"
                :options="companyOptions"
                :loading="isFetchingCompanies"
                :placeholder="t('companyAssessment.questionnaires.form.companyPlaceholder')"
                clearable
                @update:model-value="(val) => setFieldValue('company_id', val === null ? null : Number(val))"
              />
            </FormControl>
            <FormControl v-else>
              <Input
                type="number"
                min="1"
                :placeholder="t('companyAssessment.questionnaires.form.companyIdPlaceholder')"
                class="w-full"
                :model-value="values.company_id ?? ''"
                @update:model-value="(val) => setFieldValue('company_id', val === '' ? null : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="title">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('companyAssessment.questionnaires.form.titleLabel') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" :placeholder="t('companyAssessment.questionnaires.form.titlePlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="is_active">
          <FormItem>
            <FormLabel>{{ t('companyAssessment.questionnaires.form.status') }}</FormLabel>
            <Select
              :model-value="values.is_active === false ? 'inactive' : 'active'"
              @update:model-value="(val) => setFieldValue('is_active', val === 'active')"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyAssessment.questionnaires.form.statusPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="active">{{ t('companyAssessment.questionnaires.form.active') }}</SelectItem>
                <SelectItem value="inactive">{{ t('companyAssessment.questionnaires.form.inactive') }}</SelectItem>
              </SelectContent>
            </Select>
            <FormDescription>{{ t('companyAssessment.questionnaires.form.statusHint') }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="flex items-center justify-between gap-4">
        <h3 class="text-lg font-bold text-navy-internity">{{ t('companyAssessment.questionnaires.form.questionsTitle') }}</h3>
        <Button type="button" variant="outline" @click="push(emptyQuestion())">
          <Plus class="w-4 h-4 mr-2" /> {{ t('companyAssessment.questionnaires.form.addQuestion') }}
        </Button>
      </div>

      <p v-if="fields.length === 0" class="text-sm text-slate-500 text-center py-4 border rounded-md">
        {{ t('companyAssessment.questionnaires.form.noQuestions') }}
      </p>

      <div
        v-for="(field, index) in fields"
        :key="field.key"
        class="rounded-md border border-slate-200 p-4 space-y-4"
      >
        <div class="flex items-center justify-between gap-4">
          <p class="text-sm font-bold text-slate-700">{{ t('companyAssessment.questionnaires.form.questionNumber', { number: index + 1 }) }}</p>
          <Button type="button" variant="destructive" size="icon" :title="t('companyAssessment.questionnaires.form.removeQuestion')" @click="remove(index)">
            <Trash2 class="w-4 h-4" />
          </Button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField v-slot="{ componentField }" :name="`questions[${index}].question_text`">
            <FormItem class="md:col-span-2">
              <FormLabel>{{ t('companyAssessment.questionnaires.form.questionText') }}</FormLabel>
              <FormControl>
                <Input v-bind="componentField" class="w-full" :placeholder="t('companyAssessment.questionnaires.form.questionPlaceholder')" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField :name="`questions[${index}].type`">
            <FormItem class="md:col-span-2">
              <FormLabel>{{ t('companyAssessment.questionnaires.form.answerType') }}</FormLabel>
              <QuestionTypePicker
                :model-value="fields[index]?.value.type"
                @update:model-value="(val) => handleTypeChange(index, val)"
              />
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" :name="`questions[${index}].is_required`">
            <FormItem>
              <FormLabel>{{ t('companyAssessment.questionnaires.form.requiredLabel') }}</FormLabel>
              <Select
                :model-value="componentField.modelValue === false ? 'optional' : 'required'"
                @update:model-value="(val) => handleRequiredChange(index, val)"
              >
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyAssessment.questionnaires.form.requiredPlaceholder')" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="required">{{ t('companyAssessment.questionnaires.form.requiredOption') }}</SelectItem>
                  <SelectItem value="optional">{{ t('companyAssessment.questionnaires.form.optionalOption') }}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField
            v-if="fields[index]?.value.type === 'Options'"
            v-slot="{ componentField }"
            :name="`questions[${index}].options`"
          >
            <FormItem class="md:col-span-2">
              <FormLabel>{{ t('companyAssessment.questionnaires.form.answerOptions') }}</FormLabel>
              <QuestionOptionsEditor v-bind="componentField" />
              <FormDescription>{{ t('companyAssessment.questionnaires.form.optionsHint') }}</FormDescription>
              <FormMessage />
            </FormItem>
          </FormField>

          <p v-else-if="fields[index]?.value.type === 'Scale'" class="md:col-span-2 text-xs text-slate-500">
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
