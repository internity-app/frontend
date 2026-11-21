<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatClock, formatDateLong, formatDateTime } from '@/lib/date';
import { getInitials } from '@/lib/display';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DetailCallout,
  DetailEmptyState,
  DetailField,
  DetailFieldGrid,
  DetailHero,
  DetailLayout,
  DetailLoading,
  DetailMetaItem,
  DetailPage,
  DetailSection,
  DetailSteps,
  DetailTopBar,
} from '@/components/ui/detail';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { useStudentDailyReportDetailQuery } from '@/hooks/Student/DailyReports/dailyReport.queries';
import VerifyDailyReportDialog from './_components/VerifyDailyReportDialog.vue';
import {
  getDailyReportStatusVariant,
} from '@/views/Dashboard/School/Reports/DailyReports/_components/dailyReportHelpers';
import { BookOpen, Building2, CalendarDays, Clock, GraduationCap, IdCard, Images, ListChecks, School, ShieldCheck, TriangleAlert, UserCheck } from '@lucide/vue';
import type { DailyReport } from '@/types/Student/DailyReports/dailyReport';
import type { DetailCalloutVariant, DetailStep } from '@/types/Common/detail';

interface TextField {
  label: string;
  value: string | null;
}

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

const contentFields = computed<TextField[]>(() => {
  if (!report.value) return [];
  return [
    { label: t('studentJournal.dailyReports.detail.sections.workDescription'), value: report.value.work_description },
    { label: t('studentJournal.dailyReports.detail.sections.tools'), value: report.value.tools },
    { label: t('studentJournal.dailyReports.detail.sections.skills'), value: report.value.skills },
  ];
});

const issueFields = computed<TextField[]>(() => {
  if (!report.value) return [];
  return [
    { label: t('studentJournal.dailyReports.detail.sections.obstacles'), value: report.value.obstacles },
    { label: t('studentJournal.dailyReports.detail.sections.solutions'), value: report.value.solutions },
  ];
});

const placementLabel = (item: DailyReport): string => {
  switch (item.placement_type) {
    case 'School': return t('studentJournal.dailyReports.placementType.School');
    case 'Industry':
    default: return item.company_name || '-';
  }
};

const workHours = computed(() => (report.value ? `${formatClock(report.value.start_time)} - ${formatClock(report.value.end_time)}` : '-'));

const steps = computed<DetailStep[]>(() => {
  const item = report.value;
  if (!item) return [];
  const status = item.report_status;
  const isDraft = !status || status === 'Draft';
  return [
    {
      key: 'submitted',
      title: t('studentJournal.dailyReports.detail.steps.submitted'),
      description: isDraft ? t('studentJournal.dailyReports.status.Draft') : formatDateTime(item.created_at),
      status: isDraft ? 'current' : 'done',
    },
    {
      key: 'verification',
      title: t('studentJournal.dailyReports.detail.steps.verification'),
      description: item.verified_by
        ? `${t('studentJournal.dailyReports.detail.verifiedBy')} ${item.verifier?.full_name || '-'}`
        : t('studentJournal.dailyReports.detail.notVerified'),
      meta: item.verified_by ? t('studentJournal.dailyReports.detail.verifiedAt', { time: formatDateTime(item.verified_at) || '-' }) : null,
      status: status === 'Approved' ? 'done' : status === 'Rejected' ? 'rejected' : isDraft ? 'pending' : 'current',
    },
  ];
});

const feedbackVariant = computed<DetailCalloutVariant>(() => {
  switch (report.value?.report_status) {
    case 'Approved': return 'success';
    case 'Rejected': return 'danger';
    case 'Revision': return 'warning';
    default: return 'info';
  }
});
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('studentJournal.dailyReports.detail.title')"
      :subtitle="report ? formatDateLong(report.report_date) : undefined"
      back-url="/dashboard/student/daily-reports"
      :icon="BookOpen"
    >
      <template v-if="canVerify && report?.report_status === 'Submitted'" #actions>
        <Button variant="navy" @click="showVerifyDialog = true">
          <ShieldCheck class="w-4 h-4" />
          {{ t('studentJournal.dailyReports.detail.verify') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" />

    <template v-else-if="report">
      <DetailHero :title="report.student_name || '-'" :initials="getInitials(report.student_name)">
        <template #badges>
          <Badge :variant="getDailyReportStatusVariant(report.report_status)">
            {{ report.report_status ? t(`studentJournal.dailyReports.status.${report.report_status}`) : '-' }}
          </Badge>
          <Badge v-if="report.attendance_conflict_status" variant="warning">
            {{ t(`studentJournal.dailyReports.detail.conflictBadge.${report.attendance_conflict_status}`) }}
          </Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('ui.studentIdentity.nis')" :value="report.nis || '-'" :icon="IdCard" />
          <DetailMetaItem v-if="report.class_name" :label="t('ui.studentIdentity.class')" :value="report.class_name" :icon="School" />
          <DetailMetaItem v-if="report.major_name" :label="t('ui.studentIdentity.major')" :value="report.major_name" :icon="GraduationCap" />
          <DetailMetaItem :label="t('studentJournal.dailyReports.detail.date')" :value="formatDateLong(report.report_date)" :icon="CalendarDays" />
          <DetailMetaItem :label="t('studentJournal.dailyReports.detail.workHours')" :value="workHours" :icon="Clock" />
          <DetailMetaItem :label="t('studentJournal.dailyReports.detail.placement')" :value="placementLabel(report)" :icon="Building2" />
          <DetailMetaItem :label="t('studentJournal.dailyReports.detail.supervisor')" :value="report.school_supervisor_name" :icon="UserCheck" />
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailCallout
          v-if="report.attendance_conflict_status"
          variant="warning"
          :title="t('studentJournal.dailyReports.detail.attendanceConflictTitle')"
        >
          {{ t(`studentJournal.dailyReports.detail.attendanceConflict.${report.attendance_conflict_status}`, { date: formatDateLong(report.report_date) }) }}
        </DetailCallout>

        <DetailSection
          :title="t('studentJournal.dailyReports.detail.sections.content')"
          :description="t('studentJournal.dailyReports.detail.sections.contentDescription')"
          :icon="BookOpen"
        >
          <DetailFieldGrid :columns="1">
            <DetailField v-for="field in contentFields" :key="field.label" :label="field.label">
              <span v-if="field.value" class="whitespace-pre-line font-normal leading-relaxed text-slate-700">{{ field.value }}</span>
              <span v-else class="font-normal text-slate-400">-</span>
            </DetailField>
          </DetailFieldGrid>
        </DetailSection>

        <DetailSection
          :title="t('studentJournal.dailyReports.detail.sections.issues')"
          :description="t('studentJournal.dailyReports.detail.sections.issuesDescription')"
          :icon="TriangleAlert"
        >
          <DetailFieldGrid :columns="1">
            <DetailField v-for="field in issueFields" :key="field.label" :label="field.label">
              <span v-if="field.value" class="whitespace-pre-line font-normal leading-relaxed text-slate-700">{{ field.value }}</span>
              <span v-else class="font-normal text-slate-400">-</span>
            </DetailField>
          </DetailFieldGrid>
        </DetailSection>

        <DetailSection
          :title="t('studentJournal.dailyReports.detail.photoAttachments')"
          :description="t('studentJournal.dailyReports.detail.sections.attachmentsDescription')"
          :icon="Images"
        >
          <div v-if="report.attachments.length" class="grid grid-cols-2 gap-3 md:grid-cols-3">
            <button
              v-for="(attachment, index) in report.attachments"
              :key="attachment.id"
              type="button"
              class="group block min-w-0 cursor-pointer text-left"
              :aria-label="attachment.file_name || t('studentJournal.dailyReports.detail.attachmentAlt')"
              @click="openAttachment(index)"
            >
              <img
                :src="attachment.file_path"
                :alt="attachment.file_name || t('studentJournal.dailyReports.detail.attachmentAlt')"
                class="h-40 w-full rounded-md bg-slate-100 object-cover transition group-hover:opacity-90"
              />
              <p v-if="attachment.file_name" class="mt-1 truncate text-xs text-slate-500">{{ attachment.file_name }}</p>
            </button>
          </div>
          <p v-else class="text-sm text-slate-400">{{ t('studentJournal.dailyReports.detail.noAttachments') }}</p>
        </DetailSection>

        <template #aside>
          <DetailSection
            :title="t('studentJournal.dailyReports.detail.verification')"
            :description="t('studentJournal.dailyReports.detail.sections.verificationDescription')"
            :icon="ListChecks"
          >
            <DetailSteps :items="steps" />
            <DetailCallout v-if="report.feedback" class="mt-6" :variant="feedbackVariant" :title="t('studentJournal.dailyReports.detail.supervisorNote')">
              {{ report.feedback }}
            </DetailCallout>
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="BookOpen"
      :title="t('studentJournal.dailyReports.detail.notFoundTitle')"
      :description="t('studentJournal.dailyReports.detail.notFoundDescription')"
    />

    <VerifyDailyReportDialog v-if="canVerify" v-model:open="showVerifyDialog" :report="report" />
    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </DetailPage>
</template>
