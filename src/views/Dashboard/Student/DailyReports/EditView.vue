<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
import DailyReportForm from './_components/DailyReportForm.vue';
import { useStudentDailyReportDetailQuery } from '@/hooks/Student/DailyReports/dailyReport.queries';
import { useUpdateStudentDailyReportMutation } from '@/hooks/Student/DailyReports/dailyReport.mutations';
import { BookPlus, Loader2 } from '@lucide/vue';
import type { UpdateDailyReportPayload } from '@/types/Student/DailyReports/dailyReport';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const reportId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useStudentDailyReportDetailQuery(reportId);
const { mutate: updateReport, isPending } = useUpdateStudentDailyReportMutation();

const isLocked = computed(() => detailData.value?.data?.report_status === 'Approved');

watch(isLocked, (locked) => {
  if (locked) router.replace({ name: 'student.daily-reports.detail', params: { id: reportId.value } });
}, { immediate: true });

const handleUpdate = (payload: UpdateDailyReportPayload) => {
  updateReport({ id: reportId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'student.daily-reports' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('studentJournal.dailyReports.edit.title')"
      :subtitle="t('studentJournal.dailyReports.edit.subtitle')"
      backUrl="/dashboard/student/daily-reports"
      :icon="BookPlus"
    />

    <div v-if="isLoading || isLocked" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <DailyReportForm
      v-else-if="detailData?.data"
      :key="detailData.data.id"
      :report="detailData.data"
      :is-pending="isPending"
      @update="handleUpdate"
    />

    <DetailEmptyState
      v-else
      :icon="BookPlus"
      :title="t('studentJournal.dailyReports.detail.notFoundTitle')"
      :description="t('studentJournal.dailyReports.detail.notFoundDescription')"
    />
  </div>
</template>
