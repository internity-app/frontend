<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime as formatDateTimeLocale } from '@/lib/date';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { useQuestionnaireResponseDetailQuery } from '@/hooks/Company/Questionnaires/questionnaire.queries';
import { ClipboardList, Loader2 } from 'lucide-vue-next';

const { t } = useI18n();
const route = useRoute();

const questionnaireId = computed(() => Number(route.params.id));
const responseId = computed(() => Number(route.params.responseId));

const { data, isLoading, isError } = useQuestionnaireResponseDetailQuery(questionnaireId, responseId);
const response = computed(() => data.value?.data);

const formatDateTime = (value: string | null | undefined) => formatDateTimeLocale(value) || '-';
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyAssessment.questionnaires.response.title')"
      :subtitle="t('companyAssessment.questionnaires.response.subtitle')"
      :back-url="`/dashboard/company/questionnaires/${questionnaireId}`"
      :icon="ClipboardList"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="isError || !response" class="p-12 text-center text-sm text-slate-500 bg-white rounded-md border shadow-sm">
      {{ t('companyAssessment.questionnaires.response.notFound') }}
    </div>

    <template v-else>
      <div class="bg-white rounded-md border shadow-sm p-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('companyAssessment.questionnaires.response.student') }}</p>
            <p class="text-sm">{{ response.student.name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('companyAssessment.questionnaires.response.studentNumber') }}</p>
            <p class="text-sm">{{ response.student.student_number || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('companyAssessment.questionnaires.response.class') }}</p>
            <p class="text-sm">{{ response.student.class_name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('companyAssessment.questionnaires.response.submitted') }}</p>
            <p class="text-sm">{{ formatDateTime(response.submitted_at) }}</p>
          </div>
        </div>
      </div>

      <div class="space-y-4">
        <h3 class="text-lg font-bold text-slate-800">{{ t('companyAssessment.questionnaires.response.answersTitle') }}</h3>
        <div
          v-for="(answer, idx) in response.answers"
          :key="answer.id"
          class="bg-white rounded-md border shadow-sm p-5 space-y-2"
        >
          <p class="text-sm font-bold text-navy-internity">{{ idx + 1 }}. {{ answer.question_text || '-' }}</p>
          <p class="text-sm text-slate-700 rounded-md bg-slate-50 border border-slate-200 px-3 py-2 whitespace-pre-line">{{ answer.answer_text }}</p>
        </div>
        <div v-if="response.answers.length === 0" class="bg-white rounded-md border shadow-sm p-6 text-sm text-slate-500">
          {{ t('companyAssessment.questionnaires.response.noAnswers') }}
        </div>
      </div>
    </template>
  </div>
</template>
