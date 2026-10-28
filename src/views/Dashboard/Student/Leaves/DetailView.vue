<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { useStudentLeaveDetailQuery } from '@/hooks/Student/Leaves/leave.queries';
import VerifyLeaveDialog from './_components/VerifyLeaveDialog.vue';
import { formatDate, formatDateTimeShort } from '@/lib/date';
import { LEAVE_STATUS_ICON, LEAVE_TYPE_BADGE, formatLeavePeriod, getLeaveStatusVariant, isLeaveAwaitingVerification, needsCompanyApproval } from './_components/leaveHelpers';
import { CalendarOff, Loader2, Paperclip, ShieldCheck } from 'lucide-vue-next';
import type { LeaveApprovalStatus, LeaveType } from '@/types/Student/Leaves/leave';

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
const authStore = useAuthStore();
const canVerify = computed(() => authStore.hasPermission('leaves:approve'));
const isCompanyReviewer = computed(() => authStore.hasRoleType('Company'));

const leaveId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useStudentLeaveDetailQuery(leaveId);
const leave = computed(() => data.value?.data ?? null);
const canShowVerify = computed(() => canVerify.value && leave.value !== null && isLeaveAwaitingVerification(leave.value, isCompanyReviewer.value));

const showVerifyDialog = ref(false);

const isImageFile = (file: { file_name: string | null; file_path: string; mime_type?: string | null }) =>
  file.mime_type ? file.mime_type.startsWith('image/') : /\.(jpe?g|png)$/i.test(file.file_name || file.file_path);

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const imageAttachments = computed(() => (leave.value?.attachments ?? []).filter(isImageFile));

const openAttachment = (id: number) => {
  const images = imageAttachments.value.map((file) => ({ url: file.file_path, title: file.file_name || t('studentServices.leaves.detail.attachmentAlt') }));
  showPreview(images, imageAttachments.value.findIndex((file) => file.id === id));
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('studentServices.leaves.detail.title')"
      :subtitle="leave ? typeLabel(leave.leave_type) : t('studentServices.leaves.detail.loading')"
      backUrl="/dashboard/student/leaves"
      :icon="CalendarOff"
    >
      <template #action>
        <Button v-if="canShowVerify" variant="navy" @click="showVerifyDialog = true">
          <ShieldCheck class="w-4 h-4" />
          {{ t('studentServices.leaves.detail.verify') }}
        </Button>
      </template>
    </SubpageHeader>

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="leave" class="bg-white rounded-md border shadow-sm p-6 space-y-6 text-sm">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <p class="text-xs text-slate-500">{{ t('studentServices.leaves.detail.student') }}</p>
          <p class="font-bold text-navy-internity">{{ leave.internship_placement?.student?.full_name || '-' }}</p>
          <p class="text-xs text-slate-500">{{ leave.internship_placement?.student?.student_number || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">{{ t('studentServices.leaves.detail.placement') }}</p>
          <p class="font-semibold text-slate-700">{{ leave.internship_placement?.company?.name || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">{{ t('studentServices.leaves.detail.type') }}</p>
          <Badge :variant="LEAVE_TYPE_BADGE[leave.leave_type].variant" class="gap-1.5 px-2.5 py-1">
            <component :is="LEAVE_TYPE_BADGE[leave.leave_type].icon" class="w-3.5 h-3.5" />
            {{ typeLabel(leave.leave_type) }}
          </Badge>
        </div>
        <div>
          <p class="text-xs text-slate-500">{{ t('studentServices.leaves.detail.period') }}</p>
          <p class="font-semibold text-slate-700">{{ formatLeavePeriod(leave) }}</p>
        </div>
        <template v-if="leave.leave_type === 'Compensation'">
          <div>
            <p class="text-xs text-slate-500">{{ t('studentServices.leaves.detail.exchangeHolidayDate') }}</p>
            <p class="font-semibold text-slate-700">{{ leave.exchange_holiday_date ? formatDate(leave.exchange_holiday_date) : '-' }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">{{ t('studentServices.leaves.detail.targetWorkDate') }}</p>
            <p class="font-semibold text-slate-700">{{ leave.target_work_date ? formatDate(leave.target_work_date) : '-' }}</p>
          </div>
        </template>
      </div>

      <div>
        <p class="text-xs text-slate-500">{{ t('studentServices.leaves.detail.reason') }}</p>
        <p class="whitespace-pre-line text-slate-700">{{ leave.reason || '-' }}</p>
      </div>

      <div>
        <p class="text-xs text-slate-500 mb-2">{{ t('studentServices.leaves.detail.attachment') }}</p>
        <ul v-if="leave.attachments.length" class="space-y-3">
          <li v-for="file in leave.attachments" :key="file.id" class="space-y-1">
            <button v-if="isImageFile(file)" type="button" class="inline-block cursor-pointer" :aria-label="file.file_name || t('studentServices.leaves.detail.attachmentAlt')" @click="openAttachment(file.id)">
              <img
                :src="file.file_path"
                :alt="file.file_name || t('studentServices.leaves.detail.attachmentAlt')"
                class="max-h-80 rounded-lg border border-slate-200 bg-slate-100 object-contain"
              />
            </button>
            <a
              :href="file.file_path"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center gap-1 text-teal-internity hover:underline"
            >
              <Paperclip class="w-4 h-4" /> {{ file.file_name || t('studentServices.leaves.detail.viewAttachment') }}
            </a>
          </li>
        </ul>
        <p v-else class="text-slate-400">{{ t('studentServices.leaves.detail.noAttachment') }}</p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-md border border-slate-200 bg-slate-50 p-4">
        <div class="space-y-1">
          <p class="text-xs text-slate-500">{{ t('studentServices.leaves.detail.schoolApproval') }}</p>
          <Badge :variant="getLeaveStatusVariant(leave.school_approval_status)" class="gap-1.5 px-2.5 py-1">
            <component :is="LEAVE_STATUS_ICON[leave.school_approval_status]" class="w-3.5 h-3.5" />
            {{ statusLabel(leave.school_approval_status) }}
          </Badge>
          <p v-if="leave.school_verified_at" class="text-xs text-slate-500">{{ formatDateTimeShort(leave.school_verified_at) }}</p>
        </div>
        <div class="space-y-1">
          <p class="text-xs text-slate-500">{{ t('studentServices.leaves.detail.companyApproval') }}</p>
          <template v-if="needsCompanyApproval(leave)">
            <Badge :variant="getLeaveStatusVariant(leave.company_approval_status)" class="gap-1.5 px-2.5 py-1">
              <component :is="LEAVE_STATUS_ICON[leave.company_approval_status]" class="w-3.5 h-3.5" />
              {{ statusLabel(leave.company_approval_status) }}
            </Badge>
            <p v-if="leave.company_verified_at" class="text-xs text-slate-500">{{ formatDateTimeShort(leave.company_verified_at) }}</p>
          </template>
          <Badge v-else variant="outline" class="px-2.5 py-1">{{ t('studentServices.leaves.notRequired') }}</Badge>
        </div>
      </div>
    </div>

    <VerifyLeaveDialog v-if="canVerify" v-model:open="showVerifyDialog" :leave="leave" />
    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>
