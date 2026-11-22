<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import DailyReportForm from './_components/DailyReportForm.vue';
import { useCreateStudentDailyReportMutation } from '@/hooks/Student/DailyReports/dailyReport.mutations';
import { BookPlus } from '@lucide/vue';
import type { DailyReportPayload } from '@/types/Student/DailyReports/dailyReport';

const { t } = useI18n();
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
      :title="t('studentJournal.dailyReports.create.title')"
      :subtitle="t('studentJournal.dailyReports.create.subtitle')"
      backUrl="/dashboard/student/daily-reports"
      :icon="BookPlus"
    />

    <DailyReportForm :is-pending="isPending" @create="handleCreate" />
  </div>
</template>
