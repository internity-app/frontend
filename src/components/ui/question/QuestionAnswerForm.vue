<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import QuestionOptionsAnswer from '@/components/ui/question/QuestionOptionsAnswer.vue';
import QuestionScaleAnswer from '@/components/ui/question/QuestionScaleAnswer.vue';
import { Loader2, Save, X } from '@lucide/vue';

type QuestionKind = 'Options' | 'Essay' | 'Scale';

export interface AnswerableQuestion {
  id: number;
  question: string;
  question_type: QuestionKind;
  options: string[] | null;
  is_required: boolean;
}

export interface AnswerPayload {
  question_id: number;
  answer_text: string;
}

const props = withDefaults(defineProps<{
  questions: AnswerableQuestion[];
  submittedAnswers?: Record<number, string> | null;
  editMode?: boolean;
  isPending?: boolean;
  submitLabel: string;
  canSubmit?: boolean;
}>(), { canSubmit: true, editMode: false });

const emit = defineEmits<{
  (e: 'submit', answers: AnswerPayload[]): void;
  (e: 'cancel'): void;
}>();

const { t } = useI18n();

const isReadonly = computed(() => !!props.submittedAnswers && !props.editMode);

/** Kunci jawaban `q<id>` agar aman sebagai nama field vee-validate. */
const answerKey = (id: number) => `q${id}`;

const schema = computed(() => z.object({
  answers: z.object(
    Object.fromEntries(
      props.questions.map((q) => [
        answerKey(q.id),
        q.is_required
          ? z.string({ required_error: t('ui.question.required') }).trim().min(1, t('ui.question.required'))
          : z.string().optional(),
      ])
    )
  ),
}));

const { handleSubmit, setFieldValue, resetForm, values } = useForm({
  validationSchema: schema,
  initialValues: { answers: {} },
});

watch(
  [() => props.submittedAnswers, () => props.editMode],
  ([submitted, editing]) => {
    if (!editing || !submitted) return;
    const prefilled: Record<string, string> = {};
    for (const [id, text] of Object.entries(submitted)) {
      prefilled[answerKey(Number(id))] = text;
    }
    resetForm({ values: { answers: prefilled } });
  },
  { immediate: true },
);

const answers = computed(() => (values.answers ?? {}) as Record<string, string | undefined>);
const answeredCount = computed(() => props.questions.filter((q) => (answers.value[answerKey(q.id)] ?? '').trim() !== '').length);
const progress = computed(() => (props.questions.length ? Math.round((answeredCount.value / props.questions.length) * 100) : 0));

const setAnswer = (questionId: number, value: unknown) => {
  setFieldValue(`answers.${answerKey(questionId)}`, String(value));
};

const onSubmit = handleSubmit((formValues) => {
  const map = formValues.answers as Record<string, string | undefined>;
  const payload = props.questions
    .map((q) => ({ question_id: q.id, answer_text: String(map[answerKey(q.id)] ?? '').trim() }))
    .filter((a) => a.answer_text !== '');

  emit('submit', payload);
});
</script>

<template>
  <form class="space-y-4" @submit.prevent="onSubmit">
    <div v-if="!isReadonly && questions.length" class="rounded-md border bg-white p-4 shadow-sm space-y-2">
      <div class="flex items-center justify-between text-sm">
        <span class="font-semibold text-navy-internity">{{ t('ui.question.answered', { answered: answeredCount, total: questions.length }) }}</span>
        <span class="text-slate-500">{{ progress }}%</span>
      </div>
      <div class="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div class="h-full rounded-full bg-teal-internity transition-all" :style="{ width: `${progress}%` }" />
      </div>
    </div>

    <div v-for="(q, idx) in questions" :key="q.id" class="bg-white rounded-md border shadow-sm p-5 space-y-3">
      <div class="flex items-start justify-between gap-3">
        <p class="text-sm font-bold text-navy-internity">
          {{ idx + 1 }}. {{ q.question }}
          <span v-if="q.is_required" class="text-red-600">*</span>
        </p>
        <Badge variant="outline" class="shrink-0">{{ t(`ui.question.types.${q.question_type}.title`) }}</Badge>
      </div>

      <!-- Mode hanya-baca: tampilkan jawaban yang sudah dikirim -->
      <template v-if="isReadonly">
        <QuestionOptionsAnswer
          v-if="q.question_type === 'Options'"
          :model-value="submittedAnswers?.[q.id]"
          :options="q.options ?? []"
          disabled
        />
        <QuestionScaleAnswer v-else-if="q.question_type === 'Scale'" :model-value="submittedAnswers?.[q.id]" disabled />
        <p v-else class="text-sm text-slate-700 rounded-md bg-slate-50 border border-slate-200 px-3 py-2 whitespace-pre-line">
          {{ submittedAnswers?.[q.id] || '-' }}
        </p>
      </template>

      <FormField v-else v-slot="{ componentField }" :name="`answers.${answerKey(q.id)}`">
        <FormItem>
          <QuestionOptionsAnswer
            v-if="q.question_type === 'Options'"
            :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
            :options="q.options ?? []"
            @update:model-value="(val) => setAnswer(q.id, val)"
          />
          <QuestionScaleAnswer
            v-else-if="q.question_type === 'Scale'"
            :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
            @update:model-value="(val) => setAnswer(q.id, val)"
          />
          <FormControl v-else>
            <Textarea v-bind="componentField" rows="4" :placeholder="t('ui.question.answerPlaceholder')" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="emit('cancel')">
        <X class="w-4 h-4" />
        {{ isReadonly ? t('ui.question.back') : t('ui.question.cancel') }}
      </Button>
      <Button v-if="!isReadonly && canSubmit" type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ submitLabel }}
      </Button>
    </div>
  </form>
</template>
