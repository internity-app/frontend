<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CalendarRange, CircleCheck, ClipboardList, PenLine } from '@lucide/vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/date';
import { FEEDBACK_QUESTION_TYPE_OPTIONS, type Feedback } from '@/types/School/Feedbacks/feedback';

const props = defineProps<{
  feedback: Feedback;
  canFill: boolean;
}>();

const emit = defineEmits<{ (e: 'fill'): void }>();

const { t, te } = useI18n();

const roleLabel = computed(() => {
  const key = `schoolFeedback.feedbacks.targetRole.${props.feedback.target_role}`;
  return te(key) ? t(key) : props.feedback.target_role;
});

const questions = computed(() => props.feedback.questions ?? []);
const requiredCount = computed(() => questions.value.filter((question) => question.is_required).length);

const typeSummary = computed(() =>
  FEEDBACK_QUESTION_TYPE_OPTIONS
    .map((type) => ({ type, count: questions.value.filter((question) => question.question_type === type).length }))
    .filter((item) => item.count > 0),
);
</script>

<template>
  <article class="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
    <header class="flex items-start gap-3">
      <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-soft-internity text-teal-dark-hover-internity">
        <ClipboardList class="size-5" />
      </span>
      <div class="min-w-0 flex-1">
        <h3 class="line-clamp-2 font-bold leading-snug text-navy-internity">{{ feedback.title }}</h3>
        <p v-if="feedback.internship_period" class="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <CalendarRange class="size-3.5 shrink-0" />
          <span class="truncate">{{ feedback.internship_period.name }}</span>
        </p>
      </div>
    </header>

    <div class="flex flex-wrap items-center gap-2">
      <Badge variant="outline">{{ roleLabel }}</Badge>
      <Badge v-if="feedback.is_submitted" variant="teal">
        <CircleCheck class="size-3" />
        {{ t('schoolFeedback.feedbacks.fill.index.filledBefore') }}
      </Badge>
      <Badge v-else variant="secondary">{{ t('schoolFeedback.feedbacks.fill.index.notFilled') }}</Badge>
    </div>

    <dl class="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-sm">
      <div>
        <dt class="text-xs text-slate-500">{{ t('schoolFeedback.feedbacks.fill.index.questions') }}</dt>
        <dd class="font-bold text-navy-internity">{{ questions.length }}</dd>
      </div>
      <div>
        <dt class="text-xs text-slate-500">{{ t('schoolFeedback.feedbacks.fill.index.required') }}</dt>
        <dd class="font-bold text-navy-internity">{{ requiredCount }}</dd>
      </div>
      <div v-if="typeSummary.length > 0" class="col-span-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-200 pt-2 text-xs text-slate-600">
        <span v-for="item in typeSummary" :key="item.type">
          {{ t(`schoolFeedback.feedbacks.questionType.${item.type}`) }}
          <strong class="text-navy-internity">{{ item.count }}</strong>
        </span>
      </div>
    </dl>

    <footer class="mt-auto space-y-3">
      <p v-if="feedback.created_at" class="text-xs text-slate-400">
        {{ t('schoolFeedback.feedbacks.fill.index.createdAt', { date: formatDate(feedback.created_at) }) }}
      </p>
      <Button v-if="canFill" variant="gradientTeal" class="w-full" @click="emit('fill')">
        <PenLine class="size-4" />
        {{ t('schoolFeedback.feedbacks.fill.index.fill') }}
      </Button>
    </footer>
  </article>
</template>
