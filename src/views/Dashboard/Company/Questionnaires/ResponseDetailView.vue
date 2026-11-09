<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime as formatDateTimeLocale } from '@/lib/date';
import { getInitials } from '@/lib/display';
import {
  DetailEmptyState,
  DetailHero,
  DetailLoading,
  DetailMetaItem,
  DetailPage,
  DetailSection,
  DetailTopBar,
} from '@/components/ui/detail';
import { useQuestionnaireResponseDetailQuery } from '@/hooks/Company/Questionnaires/questionnaire.queries';
import { CalendarRange, ClipboardList, GraduationCap, IdCard, MessageSquareText } from '@lucide/vue';

const { t } = useI18n();
const route = useRoute();

const questionnaireId = computed(() => Number(route.params.id));
const responseId = computed(() => Number(route.params.responseId));

const { data, isLoading, isError } = useQuestionnaireResponseDetailQuery(questionnaireId, responseId);
const response = computed(() => data.value?.data);

const formatDateTime = (value: string | null | undefined) => formatDateTimeLocale(value) || '-';
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('companyAssessment.questionnaires.response.title')"
      :subtitle="t('companyAssessment.questionnaires.response.subtitle')"
      :back-url="`/dashboard/company/questionnaires/${questionnaireId}`"
      :icon="ClipboardList"
    />

    <DetailLoading v-if="isLoading" />

    <DetailEmptyState
      v-else-if="isError || !response"
      :icon="ClipboardList"
      :title="t('companyAssessment.questionnaires.response.notFound')"
    />

    <template v-else>
      <DetailHero
        :title="response.student.name || '-'"
        :subtitle="response.student.student_number"
        :initials="getInitials(response.student.name)"
      >
        <template #meta>
          <DetailMetaItem :label="t('companyAssessment.questionnaires.response.studentNumber')" :value="response.student.student_number" :icon="IdCard" />
          <DetailMetaItem :label="t('companyAssessment.questionnaires.response.class')" :value="response.student.class_name" :icon="GraduationCap" />
          <DetailMetaItem :label="t('companyAssessment.questionnaires.response.submitted')" :value="formatDateTime(response.submitted_at)" :icon="CalendarRange" />
          <DetailMetaItem
            :label="t('companyAssessment.questionnaires.response.answersTitle')"
            :value="t('companyAssessment.questionnaires.detail.answersCount', { count: response.answers.length })"
            :icon="MessageSquareText"
          />
        </template>
      </DetailHero>

      <DetailSection
        :title="t('companyAssessment.questionnaires.response.answersTitle')"
        :description="t('companyAssessment.questionnaires.response.answersDescription')"
        :icon="MessageSquareText"
      >
        <ol v-if="response.answers.length > 0" class="space-y-5">
          <li v-for="(answer, idx) in response.answers" :key="answer.id" class="space-y-2">
            <p class="break-words text-sm font-bold text-navy-internity">{{ idx + 1 }}. {{ answer.question_text || '-' }}</p>
            <p class="whitespace-pre-line break-words rounded-md border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-700">{{ answer.answer_text }}</p>
          </li>
        </ol>
        <p v-else class="py-6 text-center text-sm text-slate-500">
          {{ t('companyAssessment.questionnaires.response.noAnswers') }}
        </p>
      </DetailSection>
    </template>
  </DetailPage>
</template>
