<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { useCoachingMonitoringDetailQuery } from '@/hooks/School/CoachingMonitoring/coachingMonitoring.queries';
import { useUpdateCoachingMonitoringMutation } from '@/hooks/School/CoachingMonitoring/coachingMonitoring.mutations';
import { MessageSquareText, Loader2, AlertCircle } from '@lucide/vue';
import CoachingMonitoringForm from './_components/CoachingMonitoringForm.vue';
import type { CoachingMonitoringUpdatePayload } from '@/types/School/CoachingMonitoring/coachingMonitoring';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const recordId = computed(() => Number(route.params.id));

const { data: detailData, isLoading, isError } = useCoachingMonitoringDetailQuery(recordId);
const { mutate: updateCoachingMonitoring, isPending } = useUpdateCoachingMonitoringMutation();

const onUpdate = (payload: CoachingMonitoringUpdatePayload) => {
  updateCoachingMonitoring({ id: recordId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.coaching-monitoring' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolFeedback.coachingMonitoring.edit.title')"
      :subtitle="t('schoolFeedback.coachingMonitoring.edit.subtitle')"
      backUrl="/dashboard/school/coaching-monitoring"
      :icon="MessageSquareText"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <div v-else-if="isError || !detailData?.data" class="flex flex-col items-center gap-3 p-12 bg-white rounded-md border shadow-sm text-center">
      <AlertCircle class="w-8 h-8 text-destructive" />
      <p class="text-sm text-slate-600">{{ t('schoolFeedback.coachingMonitoring.edit.loadError') }}</p>
      <Button variant="outline" @click="router.push({ name: 'school.coaching-monitoring' })">{{ t('schoolFeedback.common.backToList') }}</Button>
    </div>

    <CoachingMonitoringForm v-else :record="detailData.data" :is-pending="isPending" @update="onUpdate" />
  </div>
</template>
