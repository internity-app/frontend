<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { AlertCircle, Edit, FileText, ImageOff, Loader2, MessageSquareText } from '@lucide/vue';
import { useAuthStore } from '@/stores/auth';
import { formatDateTimeShort } from '@/lib/date';
import { formatFileSize } from '@/lib/file';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCoachingMonitoringDetailQuery } from '@/hooks/School/CoachingMonitoring/coachingMonitoring.queries';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { COACHING_MONITORING_CATEGORY_BADGE } from './_components/coachingMonitoringHelpers';
import type { CoachingMonitoringAttachment } from '@/types/School/CoachingMonitoring/coachingMonitoring';

const { t, te } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const recordId = computed(() => Number(route.params.id));
const canUpdate = computed(() => authStore.hasPermission('coaching-monitoring:update'));

const { data, isLoading, isError } = useCoachingMonitoringDetailQuery(recordId);
const record = computed(() => data.value?.data ?? null);

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const badge = computed(() => (record.value ? COACHING_MONITORING_CATEGORY_BADGE[record.value.category] : undefined));
const categoryLabel = computed(() => {
  const category = record.value?.category ?? '';
  const key = `schoolFeedback.coachingMonitoring.category.${category}`;
  return te(key) ? t(key) : category;
});

const facts = computed(() => {
  const current = record.value;
  if (!current) return [];
  return [
    { key: 'student', label: t('schoolFeedback.coachingMonitoring.detail.student'), value: current.student_name },
    { key: 'class', label: t('schoolFeedback.coachingMonitoring.detail.class'), value: current.class_name },
    { key: 'company', label: t('schoolFeedback.coachingMonitoring.detail.company'), value: current.company_name },
    { key: 'creator', label: t('schoolFeedback.coachingMonitoring.detail.recordedBy'), value: current.creator_name },
    { key: 'createdAt', label: t('schoolFeedback.coachingMonitoring.detail.recordedAt'), value: formatDateTimeShort(current.created_at) },
  ];
});

/** Foto bersifat opsional pada form tambah, dan berkas non-gambar tetap ditampilkan sebagai tautan unduhan. */
const attachments = computed(() => record.value?.attachments ?? []);
const imageAttachments = computed(() => attachments.value.filter((item) => isImage(item)));

function isImage(attachment: CoachingMonitoringAttachment): boolean {
  return !attachment.mime_type || attachment.mime_type.startsWith('image/');
}

const attachmentName = (attachment: CoachingMonitoringAttachment) =>
  attachment.file_name || t('schoolFeedback.coachingMonitoring.index.photoAlt');

const openPhoto = (attachment: CoachingMonitoringAttachment) => {
  showPreview(
    imageAttachments.value.map((item) => ({ url: item.file_path, title: attachmentName(item) })),
    imageAttachments.value.findIndex((item) => item.id === attachment.id),
  );
};
</script>

<template>
  <div class="w-full space-y-6">
    <SubpageHeader
      :title="t('schoolFeedback.coachingMonitoring.detail.title')"
      :subtitle="t('schoolFeedback.coachingMonitoring.detail.description')"
      back-url="/dashboard/school/coaching-monitoring"
      :icon="MessageSquareText"
    >
      <template v-if="canUpdate && record" #action>
        <Button variant="navy" @click="router.push({ name: 'school.coaching-monitoring.edit', params: { id: record.id } })">
          <Edit /> {{ t('schoolFeedback.common.edit') }}
        </Button>
      </template>
    </SubpageHeader>

    <div v-if="isLoading" class="flex justify-center rounded-2xl border border-slate-200 bg-white p-12 shadow-sm">
      <Loader2 class="size-8 animate-spin text-teal-internity" />
    </div>

    <div v-else-if="isError || !record" class="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
      <AlertCircle class="size-8 text-red-500" />
      <p class="text-sm text-slate-600">{{ t('schoolFeedback.coachingMonitoring.edit.loadError') }}</p>
      <Button variant="outline" @click="router.push({ name: 'school.coaching-monitoring' })">{{ t('schoolFeedback.common.backToList') }}</Button>
    </div>

    <div v-else class="grid gap-6 lg:grid-cols-3">
      <div class="space-y-6 lg:col-span-2">
        <section class="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-base font-bold text-navy-internity">{{ t('schoolFeedback.coachingMonitoring.detail.content') }}</h3>
            <Badge :variant="badge?.variant ?? 'outline'" class="gap-1.5 px-2.5 py-1">
              <component :is="badge.icon" v-if="badge" class="size-3.5" />
              {{ categoryLabel }}
            </Badge>
          </div>
          <p class="whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">{{ record.content }}</p>
        </section>

        <section class="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 class="text-base font-bold text-navy-internity">{{ t('schoolFeedback.coachingMonitoring.detail.followUp') }}</h3>
          <p v-if="record.follow_up" class="whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">{{ record.follow_up }}</p>
          <p v-else class="rounded-xl border border-dashed border-slate-200 p-3 text-sm text-slate-400">{{ t('schoolFeedback.coachingMonitoring.detail.noFollowUp') }}</p>
        </section>

        <section class="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 class="text-base font-bold text-navy-internity">{{ t('schoolFeedback.coachingMonitoring.detail.photos', { count: attachments.length }) }}</h3>

          <div v-if="attachments.length === 0" class="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
            <ImageOff class="size-6" />
            {{ t('schoolFeedback.coachingMonitoring.detail.noPhotos') }}
          </div>

          <div v-else class="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <template v-for="attachment in attachments" :key="attachment.id">
              <button
                v-if="isImage(attachment)"
                type="button"
                class="group cursor-zoom-in space-y-1.5 text-left"
                :aria-label="attachmentName(attachment)"
                @click="openPhoto(attachment)"
              >
                <span class="block aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-50 group-hover:border-teal-internity">
                  <img :src="attachment.file_path" :alt="attachmentName(attachment)" class="size-full object-cover" />
                </span>
                <span class="block truncate text-xs text-slate-500">{{ attachmentName(attachment) }} · {{ formatFileSize(attachment.file_size) }}</span>
              </button>

              <a
                v-else
                :href="attachment.file_path"
                target="_blank"
                rel="noopener noreferrer"
                class="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2 text-center text-xs text-slate-500 hover:border-teal-internity"
              >
                <FileText class="size-6 text-teal-internity" />
                <span class="line-clamp-2">{{ attachmentName(attachment) }}</span>
              </a>
            </template>
          </div>
        </section>
      </div>

      <aside class="lg:col-span-1">
        <dl class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-sm">
          <div v-for="fact in facts" :key="fact.key" class="min-w-0">
            <dt class="text-xs text-slate-500">{{ fact.label }}</dt>
            <dd class="break-words font-semibold text-navy-internity">{{ fact.value || '-' }}</dd>
          </div>
        </dl>
      </aside>
    </div>

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>
