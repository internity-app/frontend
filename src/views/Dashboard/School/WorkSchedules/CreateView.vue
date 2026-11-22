<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import WorkScheduleForm from './_components/WorkScheduleForm.vue';
import { useCreateSchoolWorkScheduleMutation } from '@/hooks/School/WorkSchedules/workSchedule.mutations';
import { CalendarClock } from '@lucide/vue';
import type { SchoolWorkSchedulePayload } from '@/types/School/WorkSchedules/workSchedule';

const router = useRouter();
const { t } = useI18n();
const { mutate: createSchedule, isPending } = useCreateSchoolWorkScheduleMutation();

const handleSubmit = (payload: SchoolWorkSchedulePayload) => {
  createSchedule(payload, {
    onSuccess: () => {
      router.push({ name: 'school.work-schedules' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPlacement.workSchedules.create.title')"
      :subtitle="t('schoolPlacement.workSchedules.create.subtitle')"
      backUrl="/dashboard/school/work-schedules"
      :icon="CalendarClock"
    />

    <WorkScheduleForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
