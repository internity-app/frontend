<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import FeedbackCard from '@/components/shared/FeedbackCard.vue';
import { useCompanyFillableFeedbacksQuery } from '@/hooks/Company/FeedbackResponses/feedbackResponse.queries';
import { Loader2, PenLine } from '@lucide/vue';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canFill = computed(() => authStore.hasPermission('feedback-responses:create'));

const { data, isLoading } = useCompanyFillableFeedbacksQuery();
const rows = computed(() => data.value?.data ?? []);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyAssessment.feedbackResponses.index.title')"
      :subtitle="t('companyAssessment.feedbackResponses.index.subtitle')"
      :icon="PenLine"
    />

    <div v-if="isLoading" class="flex justify-center rounded-md border bg-white p-12 shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <div v-else-if="rows.length === 0" class="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 bg-white p-10 text-center">
      <PenLine class="w-10 h-10 text-slate-300" />
      <p class="text-sm text-slate-500">{{ t('companyAssessment.feedbackResponses.index.empty') }}</p>
    </div>

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <FeedbackCard
        v-for="feedback in rows"
        :key="feedback.id"
        :feedback="feedback"
        :can-fill="canFill"
        :show-status="false"
        @fill="router.push({ name: 'company.feedback-responses.fill', params: { id: feedback.id } })"
      />
    </div>
  </div>
</template>
