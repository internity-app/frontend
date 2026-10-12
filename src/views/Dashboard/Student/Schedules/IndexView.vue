<script setup lang="ts">
import { computed, ref } from 'vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import StudentScheduleCalendar from '@/views/Dashboard/Company/StudentSchedules/_components/StudentScheduleCalendar.vue';
import { useStudentMonthlyScheduleQuery } from '@/hooks/Student/Schedules/schedule.queries';
import { CalendarDays } from 'lucide-vue-next';
import type { StudentMonthlyScheduleParams } from '@/types/Student/Schedules/schedule';

const today = new Date();
const year = ref(today.getFullYear());
const month = ref(today.getMonth() + 1);

const params = computed<StudentMonthlyScheduleParams>(() => ({ year: year.value, month: month.value }));
const { data, isLoading } = useStudentMonthlyScheduleQuery(params);

const days = computed(() => data.value?.data?.days ?? []);
const totalWorkingDays = computed(() => data.value?.data?.total_working_days ?? 0);

const shiftMonth = (delta: number) => {
  const next = new Date(year.value, month.value - 1 + delta, 1);
  year.value = next.getFullYear();
  month.value = next.getMonth() + 1;
};

const goToToday = () => {
  const now = new Date();
  year.value = now.getFullYear();
  month.value = now.getMonth() + 1;
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Jadwal PKL"
      subtitle="Lihat jadwal kerja harian, hari libur, dan izin Anda dalam tampilan kalender."
      :icon="CalendarDays"
    />

    <StudentScheduleCalendar
      :days="days"
      :year="year"
      :month="month"
      :total-working-days="totalWorkingDays"
      :is-loading="isLoading"
      :can-override="false"
      @prev-month="shiftMonth(-1)"
      @next-month="shiftMonth(1)"
      @today="goToToday"
    />
  </div>
</template>
