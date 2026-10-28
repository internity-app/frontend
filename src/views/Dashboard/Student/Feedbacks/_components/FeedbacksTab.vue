<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStudentFeedbacksQuery } from '@/hooks/Student/Feedbacks/feedback.queries';
import { useOwnPlacementOptionsQuery } from '@/hooks/Dashboard/ownPlacement.queries';
import { useAuthStore } from '@/stores/auth';
import { ClipboardCheck, Loader2, TriangleAlert } from 'lucide-vue-next';
import type { Feedback } from '@/types/Student/Feedbacks/feedback';
import SurveyCard from './SurveyCard.vue';

const { t } = useI18n();
const router = useRouter();

const { options: placementOptions, isLoading: isLoadingPlacements } = useAuthStore().hasPermission('placements:read')
  ? useOwnPlacementOptionsQuery(['Active', 'Completed'])
  : { options: computed(() => []), isLoading: ref(false) };
const selectedPlacementId = ref<number | undefined>(undefined);
const placementId = computed(() => selectedPlacementId.value ?? placementOptions.value[0]?.placementId);

/**
 * Menunggu daftar penempatan dimuat: tanpa itu permintaan pertama menandai
 * status terkirim dari respons mana pun milik user.
 */
const { data, isLoading } = useStudentFeedbacksQuery(placementId, computed(() => !isLoadingPlacements.value));
const rows = computed(() => data.value?.data ?? []);

const hasActiveFilters = computed(() => selectedPlacementId.value !== undefined);

const openFill = (feedback: Feedback) => {
  router.push({
    name: 'student.feedbacks.fill',
    params: { id: feedback.id },
    query: placementId.value ? { placement: String(placementId.value) } : undefined,
  });
};
</script>

<template>
  <div class="space-y-6">
    <div
      v-if="!isLoadingPlacements && placementOptions.length === 0"
      class="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    >
      <TriangleAlert class="w-4 h-4 mt-0.5 shrink-0" />
      <p>{{ t('studentServices.feedbacks.index.noPlacement') }}</p>
    </div>

    <FilterContainer v-if="placementOptions.length > 1" :has-active-filters="hasActiveFilters" @reset="selectedPlacementId = undefined">
      <Select
        :model-value="placementId ? String(placementId) : undefined"
        @update:model-value="(v) => { selectedPlacementId = Number(v); }"
      >
        <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentServices.feedbacks.index.selectStudent')" /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="opt in placementOptions" :key="opt.placementId" :value="String(opt.placementId)">
            {{ opt.studentName }} - {{ opt.companyName }}<template v-if="opt.periodName"> ({{ opt.periodName }})</template>
          </SelectItem>
        </SelectContent>
      </Select>
    </FilterContainer>

    <div v-if="isLoading" class="flex justify-center rounded-md border bg-white p-12 shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="rows.length === 0" class="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 bg-white p-10 text-center">
      <ClipboardCheck class="w-10 h-10 text-slate-300" />
      <p class="text-sm text-slate-500">{{ t('studentServices.feedbacks.index.empty') }}</p>
    </div>

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <SurveyCard
        v-for="feedback in rows"
        :key="feedback.id"
        :title="feedback.title"
        :meta="t('studentServices.feedbacks.index.questionsCount', { count: feedback.questions?.length ?? 0 })"
        :submitted="feedback.is_submitted"
        :status-label="feedback.is_submitted ? t('studentServices.feedbacks.index.submitted') : t('studentServices.feedbacks.index.notSubmitted')"
        :action-label="feedback.is_submitted ? t('studentServices.feedbacks.index.viewAnswers') : t('studentServices.feedbacks.index.fill')"
        :disabled="!placementId"
        @open="openFill(feedback)"
      />
    </div>
  </div>
</template>
