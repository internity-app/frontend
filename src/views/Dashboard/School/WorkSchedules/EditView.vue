<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import WorkScheduleForm from './_components/WorkScheduleForm.vue';
import { useSchoolWorkScheduleDetailQuery } from '@/hooks/School/WorkSchedules/workSchedule.queries';
import { useUpdateSchoolWorkScheduleMutation } from '@/hooks/School/WorkSchedules/workSchedule.mutations';
import { CalendarClock, Loader2 } from '@lucide/vue';
import type { SchoolWorkSchedulePayload } from '@/types/School/WorkSchedules/workSchedule';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const scheduleId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useSchoolWorkScheduleDetailQuery(scheduleId);
const { mutate: updateSchedule, isPending } = useUpdateSchoolWorkScheduleMutation();

const handleSubmit = (payload: SchoolWorkSchedulePayload) => {
  updateSchedule({ id: scheduleId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.work-schedules' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPlacement.workSchedules.edit.title')"
      :subtitle="t('schoolPlacement.workSchedules.edit.subtitle')"
      backUrl="/dashboard/school/work-schedules"
      :icon="CalendarClock"
    />

    <div v-if="isLoading || !detailData?.data" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <WorkScheduleForm
      v-else
      :key="detailData.data.id"
      :schedule="detailData.data"
      :is-pending="isPending"
      @submit="handleSubmit"
    />
  </div>
</template>
