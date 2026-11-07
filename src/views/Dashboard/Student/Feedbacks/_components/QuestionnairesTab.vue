<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStudentQuestionnairesQuery } from '@/hooks/Student/Questionnaires/questionnaire.queries';
import { useOwnPlacementOptionsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import { useAuthStore } from '@/stores/auth';
import { ClipboardList, Loader2, TriangleAlert } from '@lucide/vue';
import type { Questionnaire } from '@/types/Student/Questionnaires/questionnaire';
import SurveyCard from './SurveyCard.vue';

const { t } = useI18n();
const router = useRouter();

const { options: placementOptions, isLoading: isLoadingPlacements } = useAuthStore().hasPermission('placements:read')
  ? useOwnPlacementOptionsQuery()
  : { options: computed(() => []), isLoading: ref(false) };
const placementId = computed(() => placementOptions.value[0]?.placementId);

const { data, isLoading } = useStudentQuestionnairesQuery();
const rows = computed(() => data.value?.data ?? []);

const openFill = (questionnaire: Questionnaire) => {
  router.push({ name: 'student.questionnaires.fill', params: { id: questionnaire.id } });
};
</script>

<template>
  <div class="space-y-6">
    <div
      v-if="!isLoadingPlacements && placementOptions.length === 0"
      class="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    >
      <TriangleAlert class="w-4 h-4 mt-0.5 shrink-0" />
      <p>{{ t('studentServices.questionnaires.index.noPlacement') }}</p>
    </div>

    <div v-if="isLoading" class="flex justify-center rounded-md border bg-white p-12 shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="rows.length === 0" class="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 bg-white p-10 text-center">
      <ClipboardList class="w-10 h-10 text-slate-300" />
      <p class="text-sm text-slate-500">{{ t('studentServices.questionnaires.index.empty') }}</p>
    </div>

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <SurveyCard
        v-for="questionnaire in rows"
        :key="questionnaire.id"
        :title="questionnaire.title"
        :subtitle="questionnaire.company?.name"
        :meta="t('studentServices.questionnaires.index.questionsCount', { count: questionnaire.questions?.length ?? 0 })"
        :submitted="questionnaire.is_submitted"
        :status-label="questionnaire.is_submitted ? t('studentServices.questionnaires.index.submitted') : t('studentServices.questionnaires.index.notSubmitted')"
        :action-label="questionnaire.is_submitted ? t('studentServices.questionnaires.index.viewAnswers') : t('studentServices.questionnaires.index.fill')"
        :disabled="!placementId"
        @open="openFill(questionnaire)"
      />
    </div>
  </div>
</template>
