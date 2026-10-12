<script setup lang="ts">
import { useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import DailyReportForm from './_components/DailyReportForm.vue';
import { useCreateStudentDailyReportMutation } from '@/hooks/Student/DailyReports/dailyReport.mutations';
import { BookPlus } from 'lucide-vue-next';
import type { DailyReportPayload } from '@/types/Student/DailyReports/dailyReport';

const router = useRouter();
const { mutate: createReport, isPending } = useCreateStudentDailyReportMutation();

const handleCreate = (payload: DailyReportPayload) => {
  createReport(payload, {
    onSuccess: () => {
      router.push({ name: 'student.daily-reports' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Tulis Jurnal Harian"
      subtitle="Catat kegiatan PKL Anda hari ini. Jurnal langsung dikirim ke pembimbing untuk diverifikasi."
      backUrl="/dashboard/student/daily-reports"
      :icon="BookPlus"
    />

    <DailyReportForm :is-pending="isPending" @create="handleCreate" />
  </div>
</template>
