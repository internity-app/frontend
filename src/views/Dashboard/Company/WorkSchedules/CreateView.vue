<script setup lang="ts">
import { useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import WorkScheduleForm from './_components/WorkScheduleForm.vue';
import { useCreateWorkScheduleMutation } from '@/hooks/Company/WorkSchedules/workSchedule.mutations';
import { CalendarClock } from 'lucide-vue-next';
import type { WorkSchedulePayload } from '@/types/Company/WorkSchedules/workSchedule';

const router = useRouter();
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
      title="Tambah Jadwal Kerja"
      subtitle="Atur jam kerja, batas terlambat, dan hari kerja untuk sebuah cabang."
      backUrl="/dashboard/company/work-schedules"
      :icon="CalendarClock"
    />

    <WorkScheduleForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
