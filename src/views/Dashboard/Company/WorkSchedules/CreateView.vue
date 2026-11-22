<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import WorkScheduleForm from './_components/WorkScheduleForm.vue';
import { useCreateWorkScheduleMutation } from '@/hooks/Company/WorkSchedules/workSchedule.mutations';
import { CalendarClock } from '@lucide/vue';
import type { WorkSchedulePayload } from '@/types/Company/WorkSchedules/workSchedule';

const router = useRouter();
const { t } = useI18n();
const { mutate: createSchedule, isPending } = useCreateWorkScheduleMutation();

const handleSubmit = (payload: WorkSchedulePayload) => {
  createSchedule(payload, {
    onSuccess: () => {
      router.push({ name: 'company.work-schedules' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyOps.workSchedules.create.title')"
      :subtitle="t('companyOps.workSchedules.create.subtitle')"
      backUrl="/dashboard/company/work-schedules"
      :icon="CalendarClock"
    />

    <WorkScheduleForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
