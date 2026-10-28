<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm, useFieldArray } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import QuestionTypePicker from '@/components/ui/question/QuestionTypePicker.vue';
import QuestionOptionsEditor from '@/components/ui/question/QuestionOptionsEditor.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAuthStore } from '@/stores/auth';
import { toStr } from '@/lib/utils';
import { Loader2, Save, X, Plus, Trash2 } from 'lucide-vue-next';
import { FEEDBACK_QUESTION_TYPE_OPTIONS, FEEDBACK_TARGET_ROLE_OPTIONS } from '@/types/School/Feedbacks/feedback';
import type {
  Feedback,
  FeedbackPayload,
  FeedbackQuestionPayload,
  FeedbackQuestionType,
  FeedbackTargetRole,
} from '@/types/School/Feedbacks/feedback';

const props = defineProps<{
  initial?: Feedback | null;
  isPending: boolean;
  submitLabel: string;
  /**
   * Backend menolak perubahan pertanyaan bila survei sudah memiliki respon (FeedbackService::updateFeedback),
   * sehingga pada mode edit pertanyaan hanya dikirim jika benar-benar berubah.
   */
  omitUnchangedQuestions?: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: FeedbackPayload): void;
}>();

const { t, te } = useI18n();
const router = useRouter();

const targetRoleLabel = (role: string) => (te(`schoolFeedback.feedbacks.targetRole.${role}`) ? t(`schoolFeedback.feedbacks.targetRole.${role}`) : role);

const cleanOptions = (options: string[]) => options.map((o) => o.trim()).filter((o) => o !== '');

const schema = computed(() => {
  const questionSchema = z
    .object({
      question_text: z.string({ required_error: t('schoolFeedback.feedbacks.validation.questionRequired') }).trim().min(1, t('schoolFeedback.feedbacks.validation.questionRequired')),
      type: z.enum(FEEDBACK_QUESTION_TYPE_OPTIONS, { required_error: t('schoolFeedback.feedbacks.validation.typeRequired'), invalid_type_error: t('schoolFeedback.feedbacks.validation.typeInvalid') }),
      options: z.array(z.string()),
      is_required: z.boolean(),
    })
    .superRefine((q, ctx) => {
      if (q.type === 'Options') {
        const options = cleanOptions(q.options);
        if (options.length < 2) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['options'], message: t('schoolFeedback.feedbacks.validation.optionsMin') });
        } else if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['options'], message: t('schoolFeedback.feedbacks.validation.optionsUnique') });
        }
      }
    });

  return toTypedSchema(
    z.object({
      internship_period_id: z.number({ required_error: t('schoolFeedback.feedbacks.validation.periodRequired'), invalid_type_error: t('schoolFeedback.feedbacks.validation.periodRequired') }).min(1, t('schoolFeedback.feedbacks.validation.periodRequired')),
      title: z.string({ required_error: t('schoolFeedback.feedbacks.validation.titleRequired') }).trim().min(1, t('schoolFeedback.feedbacks.validation.titleRequired')).max(200, t('schoolFeedback.feedbacks.validation.titleMax')),
      target_role: z.enum(['Student', 'Parent', 'SchoolSupervisor', 'CompanySupervisor'], {
        required_error: t('schoolFeedback.feedbacks.validation.targetRequired'),
        invalid_type_error: t('schoolFeedback.feedbacks.validation.targetInvalid'),
      }),
      is_active: z.boolean(),
      questions: z.array(questionSchema).min(1, t('schoolFeedback.feedbacks.validation.questionsMin')),
    }),
  );
});

interface QuestionFormValue {
  question_text: string;
  type: FeedbackQuestionType;
  options: string[];
  is_required: boolean;
}

const emptyQuestion = (): QuestionFormValue => ({
  question_text: '',
  type: 'Essay',
  options: [],
  is_required: true,
});

const { handleSubmit, setFieldValue, resetForm, values } = useForm({
  validationSchema: schema,
  initialValues: {
    internship_period_id: 0,
    title: '',
    is_active: true,
    questions: [emptyQuestion()],
  },
});

const { data: filterOptions } = useAuthStore().hasPermission('placements:read') ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };
const periodOptions = computed(() => filterOptions.value?.data?.internship_periods ?? []);

watch(periodOptions, (periods) => {
  if (props.initial || values.internship_period_id) return;
  const activePeriod = periods.find((period) => period.is_active);
  if (activePeriod) setFieldValue('internship_period_id', activePeriod.id);
}, { immediate: true });

const { fields, push, remove, update } = useFieldArray<QuestionFormValue>('questions');

const toFormQuestions = (feedback: Feedback): QuestionFormValue[] =>
  (feedback.questions ?? []).map((q) => ({
    question_text: q.question,
    type: q.question_type,
    options: q.options ?? [],
    is_required: q.is_required,
  }));

const toQuestionPayload = (q: QuestionFormValue): FeedbackQuestionPayload => ({
  question_text: q.question_text.trim(),
  type: q.type,
  options: q.type === 'Options' ? cleanOptions(q.options) : null,
  is_required: q.is_required,
});

watch(
  () => props.initial,
  (feedback) => {
    if (!feedback) return;
    const questions = toFormQuestions(feedback);
    resetForm({
      values: {
        internship_period_id: feedback.internship_period_id,
        title: feedback.title,
        target_role: feedback.target_role,
        is_active: feedback.is_active,
        questions: questions.length ? questions : [emptyQuestion()],
      },
    });
  },
  { immediate: true },
);

const onSubmit = handleSubmit((values) => {
  const questions = values.questions.map(toQuestionPayload);
  const payload: FeedbackPayload = {
    internship_period_id: values.internship_period_id,
    title: values.title.trim(),
    target_role: values.target_role,
    is_active: values.is_active,
  };

  const initialQuestions = props.initial ? toFormQuestions(props.initial).map(toQuestionPayload) : null;
  const unchanged = initialQuestions !== null && JSON.stringify(initialQuestions) === JSON.stringify(questions);
  if (!(props.omitUnchangedQuestions && unchanged)) {
    payload.questions = questions;
  }

  emit('submit', payload);
});

const updateQuestion = (index: number, changes: Partial<QuestionFormValue>) => {
  const current = fields.value[index]?.value;
  if (current) update(index, { ...current, ...changes });
};

const handleTypeChange = (index: number, value: unknown) => {
  updateQuestion(index, { type: String(value) as FeedbackQuestionType });
};

const handleRequiredChange = (index: number, value: unknown) => {
  updateQuestion(index, { is_required: value === 'required' });
};
</script>

<template>
  <form @submit.prevent="onSubmit" class="space-y-6">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('schoolFeedback.feedbacks.form.info') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="title">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolFeedback.feedbacks.form.titleLabel') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" :placeholder="t('schoolFeedback.feedbacks.form.titlePlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="internship_period_id">
          <FormItem>
            <FormLabel>{{ t('schoolFeedback.feedbacks.form.periodLabel') }}</FormLabel>
            <Select
              :model-value="toStr(values.internship_period_id)"
              @update:model-value="(val) => setFieldValue('internship_period_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolFeedback.feedbacks.form.periodPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="period in periodOptions" :key="period.id" :value="String(period.id)">{{ period.name }}</SelectItem>
              </SelectContent>
            </Select>
            <FormDescription>{{ t('schoolFeedback.feedbacks.form.periodHint') }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="target_role">
          <FormItem>
            <FormLabel>{{ t('schoolFeedback.feedbacks.form.targetLabel') }}</FormLabel>
            <Select
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="(val) => setFieldValue('target_role', String(val) as FeedbackTargetRole)"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolFeedback.feedbacks.form.targetPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="role in FEEDBACK_TARGET_ROLE_OPTIONS" :key="role" :value="role">
                  {{ targetRoleLabel(role) }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="is_active">
          <FormItem>
            <FormLabel>{{ t('schoolFeedback.feedbacks.form.statusLabel') }}</FormLabel>
            <Select
              :model-value="componentField.modelValue === false ? 'inactive' : 'active'"
              @update:model-value="(val) => setFieldValue('is_active', val === 'active')"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolFeedback.feedbacks.form.statusPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="active">{{ t('schoolFeedback.common.active') }}</SelectItem>
                <SelectItem value="inactive">{{ t('schoolFeedback.common.inactive') }}</SelectItem>
              </SelectContent>
            </Select>
            <FormDescription>{{ t('schoolFeedback.feedbacks.form.statusHint') }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="flex items-center justify-between gap-4">
        <h3 class="text-lg font-bold text-navy-internity">{{ t('schoolFeedback.feedbacks.form.questionsTitle') }}</h3>
        <Button type="button" variant="outline" @click="push(emptyQuestion())">
          <Plus class="w-4 h-4 " /> {{ t('schoolFeedback.feedbacks.form.addQuestion') }}
        </Button>
      </div>

      <div
        v-for="(field, index) in fields"
        :key="field.key"
        class="rounded-md border border-slate-200 p-4 space-y-4"
      >
        <div class="flex items-center justify-between gap-4">
          <p class="text-sm font-bold text-slate-700">{{ t('schoolFeedback.feedbacks.form.questionNumber', { number: index + 1 }) }}</p>
          <Button
            type="button"
            variant="destructive"
            size="icon"
            :title="t('schoolFeedback.feedbacks.form.removeQuestion')"
            :disabled="fields.length <= 1"
            @click="remove(index)"
          >
            <Trash2 class="w-4 h-4" />
          </Button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField v-slot="{ componentField }" :name="`questions[${index}].question_text`">
            <FormItem class="md:col-span-2">
              <FormLabel>{{ t('schoolFeedback.feedbacks.form.questionText') }}</FormLabel>
              <FormControl>
                <Input v-bind="componentField" :placeholder="t('schoolFeedback.feedbacks.form.questionPlaceholder')" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField :name="`questions[${index}].type`">
            <FormItem class="md:col-span-2">
              <FormLabel>{{ t('schoolFeedback.feedbacks.form.answerType') }}</FormLabel>
              <QuestionTypePicker
                :model-value="fields[index]?.value.type"
                @update:model-value="(val) => handleTypeChange(index, val)"
              />
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" :name="`questions[${index}].is_required`">
            <FormItem>
              <FormLabel>{{ t('schoolFeedback.feedbacks.form.requiredLabel') }}</FormLabel>
              <Select
                :model-value="componentField.modelValue === false ? 'optional' : 'required'"
                @update:model-value="(val) => handleRequiredChange(index, val)"
              >
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolFeedback.feedbacks.form.requiredPlaceholder')" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="required">{{ t('schoolFeedback.feedbacks.form.requiredOption') }}</SelectItem>
                  <SelectItem value="optional">{{ t('schoolFeedback.feedbacks.form.optionalOption') }}</SelectItem>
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
              <FormLabel>{{ t('schoolFeedback.feedbacks.form.answerOptions') }}</FormLabel>
              <QuestionOptionsEditor v-bind="componentField" />
              <FormDescription>{{ t('schoolFeedback.feedbacks.form.optionsHint') }}</FormDescription>
              <FormMessage />
            </FormItem>
          </FormField>

          <p v-else-if="fields[index]?.value.type === 'Scale'" class="md:col-span-2 text-xs text-slate-500">
            {{ t('schoolFeedback.feedbacks.form.scaleHint') }}
          </p>
          <p v-else class="md:col-span-2 text-xs text-slate-500">
            {{ t('schoolFeedback.feedbacks.form.essayHint') }}
          </p>
        </div>
      </div>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'school.feedbacks' })">
        <X class="w-4 h-4 " />
        {{ t('schoolFeedback.common.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 " />
        {{ submitLabel }}
      </Button>
    </div>
  </form>
</template>
