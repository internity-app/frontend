<script setup lang="ts">
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { useUserAppFeedbackDetailQuery } from '@/hooks/AppFeedbacks/appFeedback.queries';
import { formatDate, formatDateLong } from '@/lib/date';
import { MessageSquare } from 'lucide-vue-next';

const route = useRoute();
const { t, te } = useI18n();
const id = route.params.id as string;

const { data: feedbackData, isLoading } = useUserAppFeedbackDetailQuery(id);

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const openScreenshot = () => {
  const screenshot = feedbackData.value?.data?.screenshot;
  if (!screenshot) return;
  showPreview([{ url: screenshot.url, title: screenshot.original_name }]);
};

const getStatusLabel = (status: string): string => (te(`feedback.status.${status}`) ? t(`feedback.status.${status}`) : status);
const getCategoryLabel = (category: string): string => (te(`feedback.category.${category}`) ? t(`feedback.category.${category}`) : category);
const getClientLabel = (client: string): string => (te(`feedback.client.${client}`) ? t(`feedback.client.${client}`) : client);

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
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('feedback.detail.title')"
      :subtitle="t('feedback.detail.subtitle')"
      backUrl="/dashboard/app-feedbacks"
      :icon="MessageSquare"
    />

    <div v-if="isLoading" class="flex justify-center p-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
    </div>

    <div v-else-if="feedbackData?.data" class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="md:col-span-2 space-y-6">
        <div class="bg-white rounded-md border shadow-sm p-6">
          <div class="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 class="text-xl font-bold text-navy-internity">{{ feedbackData.data.title }}</h2>
              <p class="text-sm text-slate-500 mt-1">
                {{ t('feedback.detail.sentAt', { date: formatDateLong(feedbackData.data.created_at) }) }}
              </p>
            </div>
            <Badge :variant="getStatusVariant(feedbackData.data.status)" class="uppercase tracking-wider">
              {{ getStatusLabel(feedbackData.data.status) }}
            </Badge>
          </div>

          <div class="space-y-4">
            <div>
              <h3 class="text-sm font-semibold text-slate-700 mb-2">{{ t('feedback.detail.description') }}</h3>
              <div class="p-4 bg-slate-50 rounded-md text-slate-700 whitespace-pre-wrap text-sm leading-relaxed border border-slate-100">
                {{ feedbackData.data.description }}
              </div>
            </div>

            <div v-if="feedbackData.data.screenshot">
              <h3 class="text-sm font-semibold text-slate-700 mb-2">{{ t('feedback.detail.attachment') }}</h3>
              <button type="button" class="inline-block cursor-pointer" @click="openScreenshot">
                <img
                  :src="feedbackData.data.screenshot.url"
                  :alt="feedbackData.data.screenshot.original_name"
                  class="max-h-80 rounded-md border border-slate-200 object-contain"
                />
              </button>
              <p class="text-xs text-slate-500 mt-1">{{ feedbackData.data.screenshot.original_name }}</p>
            </div>
          </div>
        </div>

        <div v-if="feedbackData.data.admin_notes" class="bg-teal-50/50 rounded-md border border-teal-100 shadow-sm p-6">
          <h3 class="text-sm font-semibold text-teal-800 mb-3 flex items-center gap-2">
            <MessageSquare class="w-4 h-4" />
            {{ t('feedback.detail.adminResponse') }}
          </h3>
          <div class="p-4 bg-white rounded-md text-teal-900 whitespace-pre-wrap text-sm leading-relaxed border border-teal-100 shadow-sm">
            {{ feedbackData.data.admin_notes }}
          </div>
        </div>
      </div>

      <div class="space-y-6">
        <div class="bg-white rounded-md border shadow-sm p-6">
          <h3 class="font-semibold text-navy-internity mb-4">{{ t('feedback.detail.additionalInfo') }}</h3>
          <dl class="space-y-4">
            <div>
              <dt class="text-xs text-slate-500 mb-1 uppercase tracking-wider">{{ t('feedback.detail.category') }}</dt>
              <dd class="text-sm font-medium">{{ getCategoryLabel(feedbackData.data.category) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-slate-500 mb-1 uppercase tracking-wider">{{ t('feedback.detail.platform') }}</dt>
              <dd class="text-sm font-medium">{{ getClientLabel(feedbackData.data.client_type) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-slate-500 mb-1 uppercase tracking-wider">{{ t('feedback.detail.updatedAt') }}</dt>
              <dd class="text-sm font-medium">
                {{ formatDate(feedbackData.data.updated_at) }}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>
