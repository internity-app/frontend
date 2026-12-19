<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate, formatDateTime, formatDateTimeShort } from '@/lib/date';
import { formatFileSize } from '@/lib/file';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
import ChatAvatar from '@/views/Dashboard/General/Chats/_components/ChatAvatar.vue';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useSchoolAnnouncementsQuery, useSchoolAnnouncementDetailQuery } from '@/hooks/School/Announcements/announcement.queries';
import { Megaphone, Calendar, User, Download, Loader2, ChevronLeft, ChevronRight, Clock, AlertCircle, CalendarX2, Paperclip } from '@lucide/vue';
import { useAuthStore } from '@/lib/stores/auth';
import { ANNOUNCEMENT_STATUS_VARIANTS } from '@/types/School/Announcements/announcement';

const { t } = useI18n();
const showStatus = useAuthStore().hasRoleType('School');
const { pageIndex, handlePageChange } = usePagination();
const filters = computed(() => ({ page: pageIndex.value }));
const { data, isLoading } = useSchoolAnnouncementsQuery(filters);

const selectedAnnouncementId = ref<number | null>(null);
const isDialogOpen = ref(false);

const { data: detailData, isLoading: isLoadingDetail } = useSchoolAnnouncementDetailQuery(selectedAnnouncementId);
const detail = computed(() => detailData.value?.data);
const isDetailExpired = computed(() => !!detail.value?.expires_at && new Date(detail.value.expires_at).getTime() <= Date.now());
const validityLabel = computed(() => {
  if (!detail.value?.expires_at) return t('schoolFeedback.announcements.board.unlimitedValidity');
  if (isDetailExpired.value) return t('schoolFeedback.announcements.status.expired');
  return t('schoolFeedback.announcements.board.validUntil', { date: formatDate(detail.value.expires_at) });
});

const openDetail = (id: number) => {
  selectedAnnouncementId.value = id;
  isDialogOpen.value = true;
};

const route = useRoute();
const router = useRouter();

watch(() => route.query.id, (id) => {
  const announcementId = Number(Array.isArray(id) ? id[0] : id);
  if (announcementId > 0) openDetail(announcementId);
}, { immediate: true });

watch(isDialogOpen, (open) => {
  if (!open && route.query.id) router.replace({ query: {} });
});
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolFeedback.announcements.board.title')"
      :subtitle="t('schoolFeedback.announcements.board.subtitle')"
      :icon="Megaphone"
    />

    <div v-if="isLoading" class="flex justify-center p-12">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <div v-else-if="!data?.data || data.data.data.length === 0" class="flex flex-col items-center justify-center p-12 text-slate-500 bg-white rounded-md border border-slate-200">
      <Megaphone class="w-12 h-12 mb-4 opacity-50" />
      <p class="text-lg">{{ t('schoolFeedback.announcements.board.empty') }}</p>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card 
        v-for="announcement in data.data.data" 
        :key="announcement.id"
        class="cursor-pointer hover:shadow-md transition-shadow flex flex-col h-full"
        @click="openDetail(announcement.id)"
      >
        <CardHeader class="pb-3">
          <div class="flex flex-wrap justify-between items-start gap-2 mb-2">
            <div class="flex flex-wrap gap-2">
              <Badge :variant="announcement.type === 'vacancy' ? 'warning' : 'teal'">
                {{ announcement.type === 'vacancy' ? t('schoolFeedback.announcements.type.vacancy') : t('schoolFeedback.announcements.type.announcement') }}
              </Badge>
              <Badge v-if="showStatus && announcement.status" :variant="ANNOUNCEMENT_STATUS_VARIANTS[announcement.status]">
                {{ t(`schoolFeedback.announcements.status.${announcement.status}`) }}
              </Badge>
            </div>
              <span class="text-xs text-slate-500 flex items-center">
                <Calendar class="w-3 h-3 mr-1" />
                {{ formatDate(announcement.created_at) }}
              </span>
            </div>
            <p v-if="announcement.edited_after_publish_at" class="text-xs font-medium text-amber-700 mb-1">
              {{ t('schoolFeedback.announcements.board.editedAt', { date: formatDateTimeShort(announcement.edited_after_publish_at) }) }}
            </p>
          <CardTitle class="line-clamp-2 text-base wrap-break-word sm:text-lg">{{ announcement.title }}</CardTitle>
          <CardDescription class="line-clamp-3 text-sm mt-2 wrap-break-word">
            {{ announcement.content }}
          </CardDescription>
        </CardHeader>
        
        <CardFooter class="mt-auto pt-4 border-t text-xs text-slate-500 flex flex-wrap justify-between gap-2">
          <div class="flex items-center">
            <User class="w-3 h-3 mr-1" />
            {{ announcement.creator?.full_name || t('common.roleType.admin') }}
          </div>
          <div v-if="announcement.attachments.length > 0" class="flex items-center text-teal-internity">
            <Download class="w-3 h-3 mr-1" /> {{ t('schoolFeedback.announcements.board.attachment') }}
          </div>
        </CardFooter>
      </Card>
    </div>

    <div v-if="data?.data?.meta && data.data.meta.last_page > 1" class="flex flex-col items-center gap-3 px-2 py-4 sm:flex-row sm:justify-between">
      <div class="text-sm text-slate-500">
        {{ t('ui.table.page', { page: pageIndex, count: data.data.meta.last_page }) }}
      </div>
      <div class="flex w-full items-center gap-2 sm:w-auto">
        <Button
          variant="outline"
          size="sm"
          class="flex-1 sm:flex-none"
          :disabled="pageIndex <= 1"
          @click="handlePageChange(pageIndex - 1)"
        >
          <ChevronLeft class="h-4 w-4 mr-1" />
          {{ t('schoolFeedback.announcements.board.previous') }}
        </Button>
        <Button
          variant="outline"
          size="sm"
          class="flex-1 sm:flex-none"
          :disabled="pageIndex >= (data.data.meta?.last_page || 1)"
          @click="handlePageChange(pageIndex + 1)"
        >
          {{ t('schoolFeedback.announcements.board.next') }}
          <ChevronRight class="h-4 w-4 ml-1" />
        </Button>
      </div>
    </div>

    <Dialog :open="isDialogOpen" @update:open="isDialogOpen = $event">
      <DialogContent class="overflow-x-hidden sm:max-w-2xl">
        <DialogTitle class="sr-only">{{ t('schoolFeedback.announcements.board.detailTitle') }}</DialogTitle>
        <DialogDescription class="sr-only">{{ t('schoolFeedback.announcements.board.detailDescription') }}</DialogDescription>
        <div v-if="isLoadingDetail" class="flex justify-center p-12">
          <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
        </div>
        
        <div v-else-if="detail" class="flex min-w-0 flex-col">
          <p class="flex items-center gap-1.5 pr-8 text-xs text-slate-400">
            <Clock class="size-3.5 shrink-0" />
            {{ formatDateTime(detail.published_at ?? detail.created_at) }}
          </p>

          <div class="mt-4 flex flex-wrap items-center gap-2">
            <Badge :variant="detail.type === 'vacancy' ? 'warning' : 'teal'">
              {{ detail.type === 'vacancy' ? t('schoolFeedback.announcements.type.vacancy') : t('schoolFeedback.announcements.type.announcement') }}
            </Badge>
            <Badge :variant="isDetailExpired ? 'destructive' : 'teal'">
              <AlertCircle v-if="isDetailExpired" />
              <Clock v-else />
              {{ validityLabel }}
            </Badge>
            <Badge v-if="showStatus && detail.status === 'scheduled'" :variant="ANNOUNCEMENT_STATUS_VARIANTS.scheduled">
              {{ t('schoolFeedback.announcements.status.scheduled') }}
            </Badge>
            <Badge v-if="detail.edited_after_publish_at" variant="secondary">
              {{ t('schoolFeedback.announcements.board.editedAt', { date: formatDateTimeShort(detail.edited_after_publish_at) }) }}
            </Badge>
          </div>

          <h2 class="mt-3 text-xl font-bold leading-snug text-navy-internity wrap-break-word md:text-2xl">{{ detail.title }}</h2>

          <div v-if="detail.creator" class="mt-4 flex min-w-0 items-center gap-3">
            <ChatAvatar :name="detail.creator.full_name" :src="detail.creator.avatar" />
            <div class="min-w-0">
              <p class="truncate text-sm font-bold text-navy-internity md:text-base">{{ detail.creator.full_name }}</p>
              <div class="mt-1 flex min-w-0 flex-wrap items-center gap-1.5">
                <span v-if="detail.creator.role_name" class="rounded-md bg-teal-internity/10 px-1.5 py-0.5 text-xs font-semibold text-teal-internity">
                  {{ detail.creator.role_name }}
                </span>
                <span class="truncate text-xs text-slate-500 md:text-sm">{{ detail.creator.email }}</span>
              </div>
            </div>
          </div>

          <hr class="my-5 border-teal-internity/10" />

          <div
            v-if="detail.expires_at"
            :class="[
              'mb-5 flex items-start gap-3 rounded-xl border p-4',
              isDetailExpired ? 'border-red-200 bg-red-50' : 'border-teal-internity/20 bg-teal-internity/5',
            ]"
          >
            <CalendarX2 :class="['size-5 shrink-0', isDetailExpired ? 'text-red-600' : 'text-teal-internity']" />
            <div class="min-w-0 text-xs leading-relaxed text-slate-600">
              <p class="text-sm font-bold text-navy-internity">{{ t('schoolFeedback.announcements.board.validityPeriod') }}</p>
              <p class="mt-0.5">{{ t('schoolFeedback.announcements.board.publishedOn', { date: formatDateTime(detail.published_at ?? detail.created_at) }) }}</p>
              <p>{{ t('schoolFeedback.announcements.board.expiresOn', { date: formatDateTime(detail.expires_at) }) }}</p>
            </div>
          </div>

          <p class="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-slate-700 md:text-base">{{ detail.content }}</p>

          <div v-if="detail.majors?.length" class="mt-5">
            <p class="mb-2 text-sm font-semibold text-navy-internity">{{ t('schoolFeedback.announcements.board.targetMajors') }}</p>
            <div class="flex flex-wrap gap-2">
              <Badge v-for="major in detail.majors" :key="major.id" variant="secondary">{{ major.name }}</Badge>
            </div>
          </div>

          <div v-if="detail.attachments.length" class="mt-6">
            <p class="mb-3 text-sm font-semibold text-navy-internity">{{ t('schoolFeedback.announcements.board.attachmentsTitle') }}</p>
            <ul class="space-y-2">
              <li
                v-for="file in detail.attachments"
                :key="file.id"
                class="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
              >
                <span class="flex shrink-0 items-center justify-center rounded-lg bg-teal-internity/10 p-2 text-teal-internity">
                  <Paperclip class="size-4" />
                </span>
                <div class="min-w-0 flex-1 text-sm font-semibold">
                  <FileAttachmentLink
                    :file="file"
                    :gallery="detail.attachments"
                    :label="file.file_name || t('schoolFeedback.announcements.board.downloadAttachment')"
                  />
                </div>
                <span v-if="file.file_size" class="shrink-0 rounded-md bg-teal-internity/10 px-2 py-0.5 text-xs font-semibold text-teal-internity">
                  {{ formatFileSize(file.file_size) }}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>





