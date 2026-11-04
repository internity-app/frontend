<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useFillableFeedbacksQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { Loader2, PenLine } from 'lucide-vue-next';

const { t, te } = useI18n();
const router = useRouter();

const targetRoleLabel = (role: string) => (te(`schoolFeedback.feedbacks.targetRole.${role}`) ? t(`schoolFeedback.feedbacks.targetRole.${role}`) : role);
const authStore = useAuthStore();

/**
 * School\FeedbackResponseController::index & ::store memakai `feedbacks:read`;
 * submit hanya diterima dari Guru Pembimbing (FeedbackResponseService cek relasi schoolSupervisor).
 */
const canFill = computed(() => authStore.hasPermission('feedbacks:read') && authStore.isSchoolSupervisor);

const { data, isLoading } = useFillableFeedbacksQuery();
const rows = computed(() => data.value?.data ?? []);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolFeedback.feedbacks.fill.index.title')"
      :subtitle="t('schoolFeedback.feedbacks.fill.index.subtitle')"
      :icon="PenLine"
    />

    <div v-if="isLoading" class="flex justify-center rounded-md border bg-white p-12 shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="rows.length === 0" class="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 bg-white p-10 text-center">
      <PenLine class="w-10 h-10 text-slate-300" />
      <p class="text-sm text-slate-500">{{ t('schoolFeedback.feedbacks.fill.index.empty') }}</p>
    </div>

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <div
        v-for="feedback in rows"
        :key="feedback.id"
        class="flex flex-col justify-between gap-4 rounded-md border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div class="space-y-2">
          <div class="flex items-start justify-between gap-3">
            <h3 class="font-bold text-navy-internity">{{ feedback.title }}</h3>
            <Badge variant="outline" class="shrink-0">{{ targetRoleLabel(feedback.target_role) }}</Badge>
          </div>
          <p class="text-sm text-slate-500">
            {{ t('schoolFeedback.feedbacks.index.questionsCount', { count: feedback.questions?.length ?? 0 }) }}
          </p>
        </div>

        <Button
          v-if="canFill"
          variant="gradientTeal"
          class="w-full"
          @click="router.push({ name: 'school.feedbacks.fill.form', params: { id: feedback.id } })"
        >
          <PenLine class="w-4 h-4" />
          {{ t('schoolFeedback.feedbacks.fill.index.fill') }}
        </Button>
      </div>
    </div>
  </div>
</template>
