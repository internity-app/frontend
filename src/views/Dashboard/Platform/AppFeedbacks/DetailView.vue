<script setup lang="ts">
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime } from '@/lib/date';
import { getInitials } from '@/lib/display';
import { APP_FEEDBACK_STATUS_VARIANTS } from '@/types/AppFeedbacks/appFeedback';
import { Badge } from '@/components/ui/badge';
import ImagePreviewDialog from '@/components/shared/ImagePreviewDialog.vue';
import {
  DetailCallout,
  DetailEmptyState,
  DetailField,
  DetailFieldGrid,
  DetailHero,
  DetailLoading,
  DetailMetaItem,
  DetailPage,
  DetailSection,
  DetailTopBar,
} from '@/components/ui/detail';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { useAppFeedbackDetailQuery } from '@/hooks/Platform/AppFeedbacks/appFeedback.queries';
import { CalendarRange, Cpu, FileText, Images, MessageSquare, MessageSquareReply, Monitor, Tag, User } from '@lucide/vue';

const route = useRoute();
const { t, te } = useI18n();
const id = route.params.id as string;

const { data: feedbackData, isLoading } = useAppFeedbackDetailQuery(id);

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const openAttachment = (id: number) => {
  const attachments = feedbackData.value?.data?.attachments ?? [];
  const images = attachments.map((file) => ({ url: file.file_path, title: file.file_name ?? '' }));
  showPreview(images, attachments.findIndex((file) => file.id === id));
};

const translateOrRaw = (key: string, raw: string): string => (te(key) ? t(key) : raw);

const getStatusLabel = (status: string): string => translateOrRaw(`feedback.status.${status}`, status);
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('platform.appFeedbacks.detail.title')"
      :subtitle="t('platform.appFeedbacks.detail.subtitle')"
      back-url="/dashboard/platform/app-feedbacks"
      :icon="MessageSquare"
    />

    <DetailLoading v-if="isLoading" />

    <template v-else-if="feedbackData?.data">
      <DetailHero
        :title="feedbackData.data.title ?? t('feedback.untitled')"
        :subtitle="feedbackData.data.user?.full_name || t('platform.appFeedbacks.anonymous')"
        :initials="getInitials(feedbackData.data.user?.full_name)"
        :icon="MessageSquare"
      >
        <template #badges>
          <Badge :variant="APP_FEEDBACK_STATUS_VARIANTS[feedbackData.data.status] ?? 'secondary'">
            {{ getStatusLabel(feedbackData.data.status) }}
          </Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('platform.appFeedbacks.detail.user')" :value="feedbackData.data.user?.full_name || t('platform.appFeedbacks.anonymous')" :icon="User" />
          <DetailMetaItem :label="t('platform.appFeedbacks.detail.category')" :value="translateOrRaw(`feedback.category.${feedbackData.data.category}`, feedbackData.data.category)" :icon="Tag" />
          <DetailMetaItem :label="t('platform.appFeedbacks.detail.clientType')" :value="translateOrRaw(`feedback.client.${feedbackData.data.client_type}`, feedbackData.data.client_type)" :icon="Monitor" />
          <DetailMetaItem :label="t('platform.appFeedbacks.detail.createdAt')" :value="formatDateTime(feedbackData.data.created_at)" :icon="CalendarRange" />
        </template>
      </DetailHero>

      <DetailSection
        :title="t('platform.appFeedbacks.detail.reportInfo')"
        :description="t('platform.appFeedbacks.detail.sections.reportDescription')"
        :icon="FileText"
      >
        <DetailFieldGrid :columns="1">
          <DetailField :label="t('platform.appFeedbacks.detail.titleLabel')" :value="feedbackData.data.title" />
          <DetailField :label="t('platform.appFeedbacks.detail.message')">
            <p class="whitespace-pre-wrap break-words font-normal leading-relaxed text-slate-700">{{ feedbackData.data.description }}</p>
          </DetailField>
        </DetailFieldGrid>
      </DetailSection>

      <DetailSection
        v-if="feedbackData.data.attachments.length > 0"
        :title="t('platform.appFeedbacks.detail.attachment')"
        :description="t('platform.appFeedbacks.detail.sections.attachmentDescription')"
        :icon="Images"
      >
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="file in feedbackData.data.attachments" :key="file.id" class="min-w-0">
            <button
              type="button"
              class="flex w-full cursor-pointer justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50"
              :aria-label="file.file_name ?? ''"
              @click="openAttachment(file.id)"
            >
              <img :src="file.file_path" :alt="file.file_name ?? ''" class="max-h-80 object-contain" />
            </button>
            <p v-if="file.file_name" class="mt-1 truncate text-xs text-slate-500">{{ file.file_name }}</p>
          </div>
        </div>
      </DetailSection>

      <DetailCallout
        v-if="feedbackData.data.admin_notes"
        variant="info"
        :icon="MessageSquareReply"
        :title="t('platform.appFeedbacks.adminNotes')"
      >
        {{ feedbackData.data.admin_notes }}
      </DetailCallout>

      <DetailSection
        v-if="feedbackData.data.device_info"
        :title="t('platform.appFeedbacks.detail.deviceInfo')"
        :description="t('platform.appFeedbacks.detail.sections.deviceInfoDescription')"
        :icon="Cpu"
      >
        <pre class="overflow-x-auto rounded-md bg-slate-50 p-4 text-xs text-slate-700">{{ JSON.stringify(feedbackData.data.device_info, null, 2) }}</pre>
      </DetailSection>
    </template>

    <DetailEmptyState
      v-else
      :icon="MessageSquare"
      :title="t('platform.appFeedbacks.detail.notFoundTitle')"
      :description="t('platform.appFeedbacks.detail.notFoundDescription')"
    />

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </DetailPage>
</template>
