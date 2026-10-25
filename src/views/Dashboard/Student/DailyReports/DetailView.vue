<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatClock, formatDateLong, formatDateTime } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { useStudentDailyReportDetailQuery } from '@/hooks/Student/DailyReports/dailyReport.queries';
import VerifyDailyReportDialog from './_components/VerifyDailyReportDialog.vue';
import {
  getDailyReportStatusVariant,
} from '@/views/Dashboard/School/Reports/DailyReports/_components/dailyReportHelpers';
import { BookOpen, Loader2, ShieldCheck } from 'lucide-vue-next';
import type { DailyReport } from '@/types/Student/DailyReports/dailyReport';

const { t } = useI18n();
const route = useRoute();
const authStore = useAuthStore();
const canVerify = computed(() => authStore.hasPermission('validate-daily-reports:approve'));

const reportId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useStudentDailyReportDetailQuery(reportId);
const report = computed(() => data.value?.data ?? null);

const showVerifyDialog = ref(false);

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const openAttachment = (index: number) => {
  const attachments = report.value?.attachments ?? [];
  showPreview(
    attachments.map((attachment) => ({
      url: attachment.file_path,
      title: attachment.file_name || t('studentJournal.dailyReports.detail.attachmentAlt'),
    })),
    index,
  );
};

const textSections = computed(() => {
  if (!report.value) return [];
  return [
    { label: t('studentJournal.dailyReports.detail.sections.workDescription'), value: report.value.work_description },
    { label: t('studentJournal.dailyReports.detail.sections.tools'), value: report.value.tools },
    { label: t('studentJournal.dailyReports.detail.sections.skills'), value: report.value.skills },
    { label: t('studentJournal.dailyReports.detail.sections.obstacles'), value: report.value.obstacles },
    { label: t('studentJournal.dailyReports.detail.sections.solutions'), value: report.value.solutions },
  ];
});

const placementLabel = (item: DailyReport): string => {
  switch (item.placement_type) {
    case 'Entrepreneurship': return t('studentJournal.dailyReports.placementType.Entrepreneurship');
    case 'School': return t('studentJournal.dailyReports.placementType.School');
    case 'Industry':
    default: return item.company_name || '-';
  }
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('studentJournal.dailyReports.detail.title')"
      :subtitle="report ? formatDateLong(report.report_date) : t('studentJournal.dailyReports.detail.loading')"
      backUrl="/dashboard/student/daily-reports"
      :icon="BookOpen"
    >
      <template #action>
        <Button v-if="canVerify && report && report.report_status === 'Submitted'" variant="navy" @click="showVerifyDialog = true">
          <ShieldCheck class="w-4 h-4" />
          {{ t('studentJournal.dailyReports.detail.verify') }}
        </Button>
      </template>
    </SubpageHeader>

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="report" class="grid grid-cols-1 gap-6 text-sm lg:grid-cols-3 lg:items-start">
      <div class="bg-white rounded-md border shadow-sm p-6 space-y-4 lg:col-start-3 lg:row-start-1">
        <div>
          <p class="text-xs text-slate-500">{{ t('studentJournal.dailyReports.detail.student') }}</p>
          <p class="font-bold text-navy-internity">{{ report.student_name || '-' }}</p>
          <p class="text-xs text-slate-500">{{ t('studentJournal.dailyReports.detail.nis', { nis: report.nis || '-' }) }}</p>
        </div>
        <div class="border-t border-slate-100 pt-4">
          <p class="text-xs text-slate-500">{{ t('studentJournal.dailyReports.detail.classMajor') }}</p>
          <p class="font-semibold text-slate-700">{{ report.class_name || '-' }}</p>
          <p class="text-xs text-slate-500">{{ report.major_name || '-' }}</p>
        </div>
        <div class="border-t border-slate-100 pt-4">
          <p class="text-xs text-slate-500">{{ t('studentJournal.dailyReports.detail.placement') }}</p>
          <p class="font-semibold text-slate-700">{{ placementLabel(report) }}</p>
        </div>
        <div class="border-t border-slate-100 pt-4">
          <p class="text-xs text-slate-500">{{ t('studentJournal.dailyReports.detail.supervisor') }}</p>
          <p class="font-semibold text-slate-700">{{ report.school_supervisor_name || '-' }}</p>
        </div>
        <div class="border-t border-slate-100 pt-4">
          <p class="text-xs text-slate-500">{{ t('studentJournal.dailyReports.detail.workHours') }}</p>
          <p class="font-semibold text-slate-700">{{ formatClock(report.start_time) }} - {{ formatClock(report.end_time) }}</p>
        </div>
        <div class="border-t border-slate-100 pt-4">
          <p class="mb-1 text-xs text-slate-500">{{ t('studentJournal.dailyReports.detail.status') }}</p>
          <Badge :variant="getDailyReportStatusVariant(report.report_status)">
            {{ report.report_status ? t(`studentJournal.dailyReports.status.${report.report_status}`) : '-' }}
          </Badge>
        </div>
      </div>

      <div class="bg-white rounded-md border shadow-sm p-6 space-y-6 lg:col-span-2 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <div v-for="section in textSections" :key="section.label">
          <p class="text-xs text-slate-500">{{ section.label }}</p>
          <p class="whitespace-pre-line text-slate-700">{{ section.value || '-' }}</p>
        </div>

        <div>
          <p class="text-xs text-slate-500 mb-2">{{ t('studentJournal.dailyReports.detail.photoAttachments') }}</p>
          <div v-if="report.attachments.length" class="grid grid-cols-2 gap-3 md:grid-cols-3">
            <button
              v-for="(attachment, index) in report.attachments"
              :key="attachment.id"
              type="button"
              class="block cursor-pointer text-left"
              :aria-label="attachment.file_name || t('studentJournal.dailyReports.detail.attachmentAlt')"
              @click="openAttachment(index)"
            >
              <img
                :src="attachment.file_path"
                :alt="attachment.file_name || t('studentJournal.dailyReports.detail.attachmentAlt')"
                class="h-40 w-full rounded-lg border border-slate-200 bg-slate-100 object-cover"
              />
              <p v-if="attachment.file_name" class="mt-1 truncate text-xs text-slate-500">{{ attachment.file_name }}</p>
            </button>
          </div>
          <p v-else class="text-slate-400">{{ t('studentJournal.dailyReports.detail.noAttachments') }}</p>
        </div>
      </div>

      <div class="bg-white rounded-md border shadow-sm p-6 space-y-3 lg:col-start-3 lg:row-start-2">
        <div class="flex items-center gap-2">
          <p class="text-xs font-bold text-slate-500">{{ t('studentJournal.dailyReports.detail.verification') }}</p>
          <Badge :variant="report.verified_by ? 'success' : 'secondary'">
            {{ report.verified_by ? t('studentJournal.dailyReports.detail.verified') : t('studentJournal.dailyReports.detail.notVerified') }}
          </Badge>
        </div>
        <template v-if="report.verified_by">
          <p class="text-slate-700">{{ t('studentJournal.dailyReports.detail.verifiedBy') }} <span class="font-semibold">{{ report.verifier?.full_name || '-' }}</span></p>
          <p class="text-slate-700">{{ t('studentJournal.dailyReports.detail.verifiedAt', { time: formatDateTime(report.verified_at) || '-' }) }}</p>
        </template>
        <div v-if="report.feedback" class="border-t border-slate-100 pt-3">
          <p class="text-xs text-slate-500">{{ t('studentJournal.dailyReports.detail.supervisorNote') }}</p>
          <p class="whitespace-pre-line text-slate-700">{{ report.feedback }}</p>
        </div>
      </div>
    </div>

    <VerifyDailyReportDialog v-if="canVerify" v-model:open="showVerifyDialog" :report="report" />
    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>
