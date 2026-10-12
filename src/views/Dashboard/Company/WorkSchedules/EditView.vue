<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import WorkScheduleForm from './_components/WorkScheduleForm.vue';
import { useWorkScheduleDetailQuery } from '@/hooks/Company/WorkSchedules/workSchedule.queries';
import { useUpdateWorkScheduleMutation } from '@/hooks/Company/WorkSchedules/workSchedule.mutations';
import { CalendarClock, Loader2 } from 'lucide-vue-next';
import type { WorkSchedulePayload } from '@/types/Company/WorkSchedules/workSchedule';

const route = useRoute();
const router = useRouter();
const scheduleId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useWorkScheduleDetailQuery(scheduleId);
const { mutate: updateSchedule, isPending } = useUpdateWorkScheduleMutation();

const handleSubmit = (payload: WorkSchedulePayload) => {
  updateSchedule({ id: scheduleId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'company.work-schedules' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Edit Jadwal Kerja"
      subtitle="Perbarui jam kerja, batas terlambat, dan hari kerja."
      backUrl="/dashboard/company/work-schedules"
      :icon="CalendarClock"
    />

    <div v-if="isLoading || !detailData?.data" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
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
