<script setup lang="ts">
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Badge } from '@/components/ui/badge';
import ImagePreviewDialog from '@/components/shared/ImagePreviewDialog.vue';
import {
  DetailCallout,
  DetailEmptyState,
  DetailField,
  DetailFieldGrid,
  DetailHero,
  DetailLayout,
  DetailLoading,
  DetailPage,
  DetailSection,
  DetailTopBar,
} from '@/components/ui/detail';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { useUserAppFeedbackDetailQuery } from '@/hooks/AppFeedbacks/appFeedback.queries';
import { formatDate, formatDateLong } from '@/lib/date';
import { APP_FEEDBACK_STATUS_VARIANTS } from '@/types/AppFeedbacks/appFeedback';
import { FileText, Images, Info, MessageSquare, MessageSquareReply } from '@lucide/vue';

const route = useRoute();
const { t, te } = useI18n();
const id = route.params.id as string;

const { data: feedbackData, isLoading } = useUserAppFeedbackDetailQuery(id);

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const openAttachment = (id: number) => {
  const attachments = feedbackData.value?.data?.attachments ?? [];
  const images = attachments.map((file) => ({ url: file.file_path, title: file.file_name ?? '' }));
  showPreview(images, attachments.findIndex((file) => file.id === id));
};

const getStatusLabel = (status: string): string => (te(`feedback.status.${status}`) ? t(`feedback.status.${status}`) : status);
const getCategoryLabel = (category: string): string => (te(`feedback.category.${category}`) ? t(`feedback.category.${category}`) : category);
const getClientLabel = (client: string): string => (te(`feedback.client.${client}`) ? t(`feedback.client.${client}`) : client);
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('feedback.detail.title')"
      :subtitle="t('feedback.detail.subtitle')"
      back-url="/dashboard/app-feedbacks"
      :icon="MessageSquare"
    />

    <DetailLoading v-if="isLoading" />

    <template v-else-if="feedbackData?.data">
      <DetailHero
        :title="feedbackData.data.title ?? t('feedback.untitled')"
        :subtitle="t('feedback.detail.sentAt', { date: formatDateLong(feedbackData.data.created_at) })"
        :icon="MessageSquare"
      >
        <template #badges>
          <Badge :variant="APP_FEEDBACK_STATUS_VARIANTS[feedbackData.data.status] ?? 'outline'">
            {{ getStatusLabel(feedbackData.data.status) }}
          </Badge>
          <Badge variant="neutralSoft">{{ getCategoryLabel(feedbackData.data.category) }}</Badge>
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailSection
          :title="t('feedback.detail.sections.description')"
          :description="t('feedback.detail.sections.descriptionDescription')"
          :icon="FileText"
        >
          <p class="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{{ feedbackData.data.description }}</p>
        </DetailSection>

        <DetailSection
          v-if="feedbackData.data.attachments.length > 0"
          :title="t('feedback.detail.sections.attachment')"
          :description="t('feedback.detail.sections.attachmentDescription')"
          :icon="Images"
        >
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          :title="t('feedback.detail.adminResponse')"
        >
          {{ feedbackData.data.admin_notes }}
        </DetailCallout>

        <template #aside>
          <DetailSection
            :title="t('feedback.detail.additionalInfo')"
            :description="t('feedback.detail.sections.additionalInfoDescription')"
            :icon="Info"
          >
            <DetailFieldGrid :columns="1">
              <DetailField :label="t('feedback.detail.category')" :value="getCategoryLabel(feedbackData.data.category)" />
              <DetailField :label="t('feedback.detail.platform')" :value="getClientLabel(feedbackData.data.client_type)" />
              <DetailField :label="t('feedback.detail.updatedAt')" :value="formatDate(feedbackData.data.updated_at)" />
            </DetailFieldGrid>
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="MessageSquare"
      :title="t('feedback.detail.notFoundTitle')"
      :description="t('feedback.detail.notFoundDescription')"
    />

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </DetailPage>
</template>
