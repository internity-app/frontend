<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InfoNote from '@/components/shared/InfoNote.vue';
import QuestionTypePicker from '@/components/shared/question/QuestionTypePicker.vue';
import QuestionOptionsEditor from '@/components/shared/question/QuestionOptionsEditor.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { toStr } from '@/lib/utils';
import { Loader2, Save, X, Plus, Trash2 } from '@lucide/vue';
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
      question_text: z.string({ error: t('schoolFeedback.feedbacks.validation.questionRequired') }).trim().min(1, t('schoolFeedback.feedbacks.validation.questionRequired')),
      type: z.enum(FEEDBACK_QUESTION_TYPE_OPTIONS, {
        error: (issue) => (issue.input === undefined
          ? t('schoolFeedback.feedbacks.validation.typeRequired')
          : t('schoolFeedback.feedbacks.validation.typeInvalid')),
      }),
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

  return (
    z.object({
      internship_period_id: z.number({ error: t('schoolFeedback.feedbacks.validation.periodRequired') }).min(1, t('schoolFeedback.feedbacks.validation.periodRequired')),
      title: z.string({ error: t('schoolFeedback.feedbacks.validation.titleRequired') }).trim().min(1, t('schoolFeedback.feedbacks.validation.titleRequired')).max(200, t('schoolFeedback.feedbacks.validation.titleMax')),
      target_role: z.enum(['Student', 'Parent', 'SchoolSupervisor', 'CompanySupervisor'], {
        error: (issue) => (issue.input === undefined
          ? t('schoolFeedback.feedbacks.validation.targetRequired')
          : t('schoolFeedback.feedbacks.validation.targetInvalid')),
      }),
      is_active: z.boolean(),
      questions: z.array(questionSchema).min(1, t('schoolFeedback.feedbacks.validation.questionsMin')),
    })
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

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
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
  if (activePeriod) values.internship_period_id = activePeriod.id;
}, { immediate: true });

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

const hasResponses = computed(() => (props.initial?.responses_count ?? 0) > 0);

const onSubmit = handleSubmit((formValues) => {
  const questions = formValues.questions.map(toQuestionPayload);
  const payload: FeedbackPayload = {
    internship_period_id: formValues.internship_period_id,
    title: formValues.title.trim(),
    target_role: formValues.target_role,
    is_active: formValues.is_active,
  };

  const initialQuestions = props.initial ? toFormQuestions(props.initial).map(toQuestionPayload) : null;
  const unchanged = initialQuestions !== null && JSON.stringify(initialQuestions) === JSON.stringify(questions);
  if (!hasResponses.value && !(props.omitUnchangedQuestions && unchanged)) {
    payload.questions = questions;
  }

  emit('submit', payload);
});
</script>

<template>
  <form @submit.prevent="onSubmit" class="space-y-6">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('schoolFeedback.feedbacks.form.info') }}</h3>
      <InfoNote v-if="hasResponses" variant="warning">
        {{ t('schoolFeedback.feedbacks.form.lockedByResponses') }}
      </InfoNote>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('schoolFeedback.feedbacks.form.titleLabel') }}</Label>
          <Input
            :model-value="values.title"
            :placeholder="t('schoolFeedback.feedbacks.form.titlePlaceholder')"
            @update:model-value="(val) => (values.title = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolFeedback.feedbacks.form.periodLabel') }}</Label>
          <Select
            :model-value="toStr(values.internship_period_id)"
            :disabled="hasResponses"
            @update:model-value="(val) => (values.internship_period_id = Number(val))"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolFeedback.feedbacks.form.periodPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="period in periodOptions" :key="period.id" :value="String(period.id)">{{ period.name }}</SelectItem>
            </SelectContent>
          </Select>
          <p class="text-xs text-slate-500">{{ t('schoolFeedback.feedbacks.form.periodHint') }}</p>
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolFeedback.feedbacks.form.targetLabel') }}</Label>
          <Select
            :model-value="values.target_role ? String(values.target_role) : undefined"
            :disabled="hasResponses"
            @update:model-value="(val) => (values.target_role = String(val) as FeedbackTargetRole)"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolFeedback.feedbacks.form.targetPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="role in FEEDBACK_TARGET_ROLE_OPTIONS" :key="role" :value="role">
                {{ targetRoleLabel(role) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolFeedback.feedbacks.form.statusLabel') }}</Label>
          <Select
            :model-value="values.is_active === false ? 'inactive' : 'active'"
            @update:model-value="(val) => (values.is_active = val === 'active')"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolFeedback.feedbacks.form.statusPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="active">{{ t('schoolFeedback.common.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('schoolFeedback.common.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
          <p class="text-xs text-slate-500">{{ t('schoolFeedback.feedbacks.form.statusHint') }}</p>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="flex items-center justify-between gap-4">
        <h3 class="text-lg font-bold text-navy-internity">{{ t('schoolFeedback.feedbacks.form.questionsTitle') }}</h3>
        <Button v-if="!hasResponses" type="button" variant="outline" @click="values.questions.push(emptyQuestion())">
          <Plus class="w-4 h-4 " /> {{ t('schoolFeedback.feedbacks.form.addQuestion') }}
        </Button>
      </div>

      <fieldset :disabled="hasResponses" class="space-y-6 disabled:opacity-75">
        <div
          v-for="(question, index) in values.questions"
          :key="index"
          class="rounded-md border border-slate-200 p-4 space-y-4"
        >
          <div class="flex items-center justify-between gap-4">
            <p class="text-sm font-bold text-slate-700">{{ t('schoolFeedback.feedbacks.form.questionNumber', { number: index + 1 }) }}</p>
            <Button
              v-if="!hasResponses"
              type="button"
              variant="destructive"
              size="icon"
              :title="t('schoolFeedback.feedbacks.form.removeQuestion')"
              :disabled="values.questions.length <= 1"
              @click="values.questions.splice(index, 1)"
            >
              <Trash2 class="w-4 h-4" />
            </Button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2 md:col-span-2">
              <Label>{{ t('schoolFeedback.feedbacks.form.questionText') }}</Label>
              <Input
                :model-value="question.question_text"
                :placeholder="t('schoolFeedback.feedbacks.form.questionPlaceholder')"
                @update:model-value="(val) => (question.question_text = String(val ?? ''))"
              />
            </div>

            <div class="space-y-2 md:col-span-2">
              <Label>{{ t('schoolFeedback.feedbacks.form.answerType') }}</Label>
              <QuestionTypePicker
                :model-value="question.type"
                :disabled="hasResponses"
                @update:model-value="(val) => (question.type = val as FeedbackQuestionType)"
              />
            </div>

            <div class="space-y-2">
              <Label>{{ t('schoolFeedback.feedbacks.form.requiredLabel') }}</Label>
              <Select
                :model-value="question.is_required === false ? 'optional' : 'required'"
                :disabled="hasResponses"
                @update:model-value="(val) => (question.is_required = val === 'required')"
              >
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolFeedback.feedbacks.form.requiredPlaceholder')" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="required">{{ t('schoolFeedback.feedbacks.form.requiredOption') }}</SelectItem>
                  <SelectItem value="optional">{{ t('schoolFeedback.feedbacks.form.optionalOption') }}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div v-if="question.type === 'Options'" class="space-y-2 md:col-span-2">
              <Label>{{ t('schoolFeedback.feedbacks.form.answerOptions') }}</Label>
              <QuestionOptionsEditor v-model="question.options" />
              <p class="text-xs text-slate-500">{{ t('schoolFeedback.feedbacks.form.optionsHint') }}</p>
            </div>

            <p v-else-if="question.type === 'Scale'" class="md:col-span-2 text-xs text-slate-500">
              {{ t('schoolFeedback.feedbacks.form.scaleHint') }}
            </p>
            <p v-else class="md:col-span-2 text-xs text-slate-500">
              {{ t('schoolFeedback.feedbacks.form.essayHint') }}
            </p>
          </div>
        </div>
      </fieldset>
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
