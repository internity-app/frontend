<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import DailyReportForm from './_components/DailyReportForm.vue';
import { useStudentDailyReportDetailQuery } from '@/hooks/Student/DailyReports/dailyReport.queries';
import { useOwnActivePlacementsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import type { ActivePlacementOption } from '@/hooks/Student/Placements/ownPlacement.queries';
import { useUpdateStudentDailyReportMutation } from '@/hooks/Student/DailyReports/dailyReport.mutations';
import { BookPlus, Loader2 } from '@lucide/vue';
import type { UpdateDailyReportPayload } from '@/types/Student/DailyReports/dailyReport';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const reportId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useStudentDailyReportDetailQuery(reportId);
const { mutate: updateReport, isPending } = useUpdateStudentDailyReportMutation();

const { options: completedPlacements } = useAuthStore().hasPermission('placements:read')
  ? useOwnActivePlacementsQuery(['Completed'])
  : { options: computed<ActivePlacementOption[]>(() => []) };
const isLocked = computed(() => {
  const report = detailData.value?.data;
  return !!report && (report.report_status === 'Approved'
    || completedPlacements.value.some((option) => option.placementId === report.internship_placement_id));
});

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

    <div v-if="isLoading || !detailData?.data || isLocked" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <DailyReportForm
      v-else
      :key="detailData.data.id"
      :report="detailData.data"
      :is-pending="isPending"
      @update="handleUpdate"
    />
  </div>
</template>
