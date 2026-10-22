<script setup lang="ts">
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime } from '@/lib/date';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { useAppFeedbackDetailQuery } from '@/hooks/Platform/AppFeedbacks/appFeedback.queries';
import { MessageSquare } from 'lucide-vue-next';

const route = useRoute();
const { t, te } = useI18n();
const id = route.params.id as string;

const { data: feedbackData, isLoading } = useAppFeedbackDetailQuery(id);

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const openScreenshot = () => {
  const screenshot = feedbackData.value?.data?.screenshot;
  if (!screenshot) return;
  showPreview([{ url: screenshot.url, title: screenshot.original_name }]);
};

const translateOrRaw = (key: string, raw: string): string => (te(key) ? t(key) : raw);

const getStatusLabel = (status: string): string => translateOrRaw(`feedback.status.${status}`, status);

const getStatusVariant = (s: string): BadgeVariants['variant'] => {
  switch (s) {
    case 'pending': return 'warning';
    case 'in_investigation': return 'teal';
    case 'resolved': return 'success';
    case 'rejected': return 'destructive';
    default: return 'outline';
  }
};
</script>

<template>
  <div class="space-y-6">
    <SubpageHeader
      :title="t('platform.appFeedbacks.detail.title')"
      :subtitle="t('platform.appFeedbacks.detail.subtitle')"
      back-url="/dashboard/platform/app-feedbacks"
      :icon="MessageSquare"
    />

    <div v-if="isLoading" class="flex justify-center p-8">
      <span class="text-muted-foreground">{{ t('platform.appFeedbacks.detail.loading') }}</span>
    </div>

    <div v-else-if="feedbackData?.data" class="space-y-6">
      <div class="bg-card border rounded-lg p-6 space-y-6">
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-medium">{{ t('platform.appFeedbacks.detail.reportInfo') }}</h3>
          <Badge :variant="getStatusVariant(feedbackData.data.status)">{{ getStatusLabel(feedbackData.data.status) }}</Badge>
        </div>
        
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span class="text-muted-foreground block mb-1">{{ t('platform.appFeedbacks.detail.user') }}</span>
            <span class="font-medium">{{ feedbackData.data.user?.full_name || t('platform.appFeedbacks.anonymous') }}</span>
          </div>
          <div>
            <span class="text-muted-foreground block mb-1">{{ t('platform.appFeedbacks.detail.category') }}</span>
            <span class="font-medium">{{ translateOrRaw(`feedback.category.${feedbackData.data.category}`, feedbackData.data.category) }}</span>
          </div>
          <div>
            <span class="text-muted-foreground block mb-1">{{ t('platform.appFeedbacks.detail.clientType') }}</span>
            <span class="font-medium">{{ translateOrRaw(`feedback.client.${feedbackData.data.client_type}`, feedbackData.data.client_type) }}</span>
          </div>
          <div>
            <span class="text-muted-foreground block mb-1">{{ t('platform.appFeedbacks.detail.createdAt') }}</span>
            <span class="font-medium">{{ formatDateTime(feedbackData.data.created_at) }}</span>
          </div>
        </div>

        <div>
          <span class="text-muted-foreground block mb-2 text-sm">{{ t('platform.appFeedbacks.detail.titleLabel') }}</span>
          <div class="p-4 bg-muted/50 rounded-md border text-sm">{{ feedbackData.data.title }}</div>
        </div>

        <div>
          <span class="text-muted-foreground block mb-2 text-sm">{{ t('platform.appFeedbacks.detail.message') }}</span>
          <div class="p-4 bg-muted/50 rounded-md border text-sm whitespace-pre-wrap">{{ feedbackData.data.description }}</div>
        </div>

        <div v-if="feedbackData.data.screenshot">
          <span class="text-muted-foreground block mb-2 text-sm">{{ t('platform.appFeedbacks.detail.attachment') }}</span>
          <button type="button" class="inline-block cursor-pointer" @click="openScreenshot">
            <img
              :src="feedbackData.data.screenshot.url"
              :alt="feedbackData.data.screenshot.original_name"
              class="max-h-80 rounded-md border object-contain"
            />
          </button>
          <p class="text-xs text-muted-foreground mt-1">{{ feedbackData.data.screenshot.original_name }}</p>
        </div>
        
        <div v-if="feedbackData.data.admin_notes">
          <span class="text-muted-foreground block mb-2 text-sm">{{ t('platform.appFeedbacks.adminNotes') }}</span>
          <div class="p-4 bg-muted/50 rounded-md border text-sm whitespace-pre-wrap">{{ feedbackData.data.admin_notes }}</div>
        </div>

        <div v-if="feedbackData.data.device_info">
          <span class="text-muted-foreground block mb-2 text-sm">{{ t('platform.appFeedbacks.detail.deviceInfo') }}</span>
          <pre class="p-4 bg-muted/50 rounded-md border text-xs overflow-x-auto">{{ JSON.stringify(feedbackData.data.device_info, null, 2) }}</pre>
        </div>
      </div>
    </div>

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>

