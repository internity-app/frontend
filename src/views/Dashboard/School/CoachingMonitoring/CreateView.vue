<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { useCreateCoachingMonitoringMutation } from '@/hooks/School/CoachingMonitoring/coachingMonitoring.mutations';
import { MessageSquareText } from '@lucide/vue';
import CoachingMonitoringForm from './_components/CoachingMonitoringForm.vue';
import type { CoachingMonitoringPayload } from '@/types/School/CoachingMonitoring/coachingMonitoring';

const { t } = useI18n();
const router = useRouter();
const { mutate: createCoachingMonitoring, isPending } = useCreateCoachingMonitoringMutation();

const onCreate = (payload: CoachingMonitoringPayload) => {
  createCoachingMonitoring(payload, {
    onSuccess: () => {
      router.push({ name: 'school.coaching-monitoring' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolFeedback.coachingMonitoring.create.title')"
      :subtitle="t('schoolFeedback.coachingMonitoring.create.subtitle')"
      backUrl="/dashboard/school/coaching-monitoring"
      :icon="MessageSquareText"
    />

    <CoachingMonitoringForm :is-pending="isPending" @create="onCreate" />
  </div>
</template>
