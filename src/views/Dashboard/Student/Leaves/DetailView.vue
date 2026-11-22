<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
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
import ImagePreviewDialog from '@/components/shared/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { useStudentLeaveDetailQuery } from '@/hooks/Student/Leaves/leave.queries';
import VerifyLeaveDialog from './_components/VerifyLeaveDialog.vue';
import { formatDate, formatDateTimeShort } from '@/lib/date';
import { LEAVE_STATUS_ICON, LEAVE_TYPE_BADGE, formatLeavePeriod, getInitials, getLeaveStatusVariant } from '@/lib/display';
import { isImageFile } from '@/lib/file';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
import { Building2, CalendarClock, CalendarOff, GraduationCap, Paperclip, ShieldCheck, Stamp } from '@lucide/vue';
import type { Leave, LeaveApprovalStatus, LeaveType } from '@/types/Student/Leaves/leave';
import type { DetailStep, DetailStepStatus } from '@/types/Common/detail';

const { t, te } = useI18n();
const route = useRoute();

const statusLabel = (status: LeaveApprovalStatus) => {
  const key = `studentServices.leaves.status.${status}`;
  return te(key) ? t(key) : status;
};
const typeLabel = (type: LeaveType) => {
  const key = `studentServices.leaves.type.${type}`;
  return te(key) ? t(key) : type;
};

const needsCompanyApproval = (leave: Leave): boolean => leave.internship_placement?.placement_type === 'Industry';

const isLeaveAwaitingVerification = (leave: Leave, isCompanyReviewer: boolean): boolean =>
  isCompanyReviewer
    ? needsCompanyApproval(leave) && leave.company_approval_status === 'Pending'
    : leave.school_approval_status === 'Pending';
const STEP_STATUS: Record<LeaveApprovalStatus, DetailStepStatus> = {
  Pending: 'current',
  Approved: 'done',
  Rejected: 'rejected',
};
const authStore = useAuthStore();
const canVerify = computed(() => authStore.hasPermission('leaves:approve'));
const isCompanyReviewer = computed(() => authStore.hasRoleType('Company'));

const leaveId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useStudentLeaveDetailQuery(leaveId);
const leave = computed(() => data.value?.data ?? null);
const canShowVerify = computed(() => canVerify.value && leave.value !== null && isLeaveAwaitingVerification(leave.value, isCompanyReviewer.value));

const showVerifyDialog = ref(false);

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const imageAttachments = computed(() => (leave.value?.attachments ?? []).filter(isImageFile));

const openAttachment = (id: number) => {
  const images = imageAttachments.value.map((file) => ({ url: file.file_path, title: file.file_name || t('studentServices.leaves.detail.attachmentAlt') }));
  showPreview(images, imageAttachments.value.findIndex((file) => file.id === id));
};

const companyRequired = computed(() => (leave.value ? needsCompanyApproval(leave.value) : false));

const approvalSteps = computed<DetailStep[]>(() => {
  const current = leave.value;
  if (!current) return [];
  return [
    {
      key: 'school',
      title: t('studentServices.leaves.detail.schoolApproval'),
      description: statusLabel(current.school_approval_status),
      meta: current.school_verified_at ? formatDateTimeShort(current.school_verified_at) : null,
      status: STEP_STATUS[current.school_approval_status],
    },
    {
      key: 'company',
      title: t('studentServices.leaves.detail.companyApproval'),
      description: companyRequired.value ? statusLabel(current.company_approval_status) : t('studentServices.leaves.notRequired'),
      meta: companyRequired.value && current.company_verified_at ? formatDateTimeShort(current.company_verified_at) : null,
      status: companyRequired.value ? STEP_STATUS[current.company_approval_status] : 'pending',
    },
  ];
});
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('studentServices.leaves.detail.title')"
      :subtitle="t('studentServices.leaves.detail.subtitle')"
      back-url="/dashboard/student/leaves"
      :icon="CalendarOff"
    >
      <template v-if="canShowVerify" #actions>
        <Button variant="navy" @click="showVerifyDialog = true">
          <ShieldCheck class="w-4 h-4" />
          {{ t('studentServices.leaves.detail.verify') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" />

    <template v-else-if="leave">
      <DetailHero
        :title="leave.internship_placement?.student?.full_name || '-'"
        :subtitle="leave.internship_placement?.student?.student_number"
        :initials="getInitials(leave.internship_placement?.student?.full_name)"
      >
        <template #badges>
          <Badge :variant="LEAVE_TYPE_BADGE[leave.leave_type].variant" class="gap-1.5">
            <component :is="LEAVE_TYPE_BADGE[leave.leave_type].icon" class="w-3.5 h-3.5" />
            {{ typeLabel(leave.leave_type) }}
          </Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('studentServices.leaves.detail.placement')" :value="leave.internship_placement?.company?.name" :icon="Building2" />
          <DetailMetaItem :label="t('studentServices.leaves.detail.period')" :value="formatLeavePeriod(leave)" :icon="CalendarClock" />
          <DetailMetaItem :label="t('studentServices.leaves.detail.schoolApproval')" :icon="GraduationCap">
            <Badge :variant="getLeaveStatusVariant(leave.school_approval_status)" class="gap-1.5">
              <component :is="LEAVE_STATUS_ICON[leave.school_approval_status]" class="w-3.5 h-3.5" />
              {{ statusLabel(leave.school_approval_status) }}
            </Badge>
          </DetailMetaItem>
          <DetailMetaItem :label="t('studentServices.leaves.detail.companyApproval')" :icon="Stamp">
            <Badge v-if="companyRequired" :variant="getLeaveStatusVariant(leave.company_approval_status)" class="gap-1.5">
              <component :is="LEAVE_STATUS_ICON[leave.company_approval_status]" class="w-3.5 h-3.5" />
              {{ statusLabel(leave.company_approval_status) }}
            </Badge>
            <Badge v-else variant="outline">{{ t('studentServices.leaves.notRequired') }}</Badge>
          </DetailMetaItem>
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailSection
          :title="t('studentServices.leaves.detail.sections.request')"
          :description="t('studentServices.leaves.detail.sections.requestDescription')"
          :icon="CalendarOff"
        >
          <DetailFieldGrid>
            <DetailField :label="t('studentServices.leaves.detail.type')">
              <Badge :variant="LEAVE_TYPE_BADGE[leave.leave_type].variant" class="gap-1.5">
                <component :is="LEAVE_TYPE_BADGE[leave.leave_type].icon" class="w-3.5 h-3.5" />
                {{ typeLabel(leave.leave_type) }}
              </Badge>
            </DetailField>
            <DetailField :label="t('studentServices.leaves.detail.period')" :value="formatLeavePeriod(leave)" />
            <template v-if="leave.leave_type === 'Compensation'">
              <DetailField :label="t('studentServices.leaves.detail.exchangeHolidayDate')" :value="leave.exchange_holiday_date ? formatDate(leave.exchange_holiday_date) : null" />
              <DetailField :label="t('studentServices.leaves.detail.targetWorkDate')" :value="leave.target_work_date ? formatDate(leave.target_work_date) : null" />
            </template>
          </DetailFieldGrid>

          <DetailCallout class="mt-6" :title="t('studentServices.leaves.detail.reason')">
            {{ leave.reason || '-' }}
          </DetailCallout>
        </DetailSection>

        <DetailSection
          :title="t('studentServices.leaves.detail.sections.attachments')"
          :description="t('studentServices.leaves.detail.sections.attachmentsDescription')"
          :icon="Paperclip"
        >
          <ul v-if="leave.attachments.length" class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <li v-for="file in leave.attachments" :key="file.id" class="min-w-0 space-y-2">
              <button
                v-if="isImageFile(file)"
                type="button"
                class="block w-full cursor-pointer overflow-hidden rounded-md border border-slate-200 bg-slate-50"
                :aria-label="file.file_name || t('studentServices.leaves.detail.attachmentAlt')"
                @click="openAttachment(file.id)"
              >
                <img
                  :src="file.file_path"
                  :alt="file.file_name || t('studentServices.leaves.detail.attachmentAlt')"
                  class="max-h-64 w-full object-contain"
                />
              </button>
              <FileAttachmentLink :file="file" :gallery="leave.attachments" :label="file.file_name || t('studentServices.leaves.detail.viewAttachment')" />
            </li>
          </ul>
          <p v-else class="text-sm text-slate-400">{{ t('studentServices.leaves.detail.noAttachment') }}</p>
        </DetailSection>

        <template #aside>
          <DetailSection
            :title="t('studentServices.leaves.detail.approvalSteps')"
            :description="t('studentServices.leaves.detail.approvalStepsDescription')"
            :icon="ShieldCheck"
          >
            <DetailSteps :items="approvalSteps" />
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="CalendarOff"
      :title="t('studentServices.leaves.detail.notFoundTitle')"
      :description="t('studentServices.leaves.detail.notFoundDescription')"
    />

    <VerifyLeaveDialog v-if="canVerify" v-model:open="showVerifyDialog" :leave="leave" />
    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </DetailPage>
</template>
