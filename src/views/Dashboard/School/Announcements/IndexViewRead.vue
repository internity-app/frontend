<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate, formatDateTimeShort } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useSchoolAnnouncementsQuery, useSchoolAnnouncementDetailQuery } from '@/hooks/School/Announcements/announcement.queries';
import { Megaphone, Calendar, User, Download, Loader2, ChevronLeft, ChevronRight, X } from '@lucide/vue';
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
              <Badge :variant="announcement.type === 'vacancy' ? 'teal' : 'navy'">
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
      <DialogContent class="sm:max-w-3xl overflow-x-hidden">
        <DialogTitle class="sr-only">{{ t('schoolFeedback.announcements.board.detailTitle') }}</DialogTitle>
        <DialogDescription class="sr-only">{{ t('schoolFeedback.announcements.board.detailDescription') }}</DialogDescription>
        <div v-if="isLoadingDetail" class="flex justify-center p-12">
          <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
        </div>
        
        <div v-else-if="detailData?.data">
          <DialogHeader class="mb-4">
            <div class="flex flex-wrap items-center gap-2 mb-3">
              <Badge :variant="detailData.data.type === 'vacancy' ? 'teal' : 'navy'">
                {{ detailData.data.type === 'vacancy' ? t('schoolFeedback.announcements.type.vacancy') : t('schoolFeedback.announcements.type.announcement') }}
              </Badge>
              <Badge v-if="showStatus && detailData.data.status" :variant="ANNOUNCEMENT_STATUS_VARIANTS[detailData.data.status]">
                {{ t(`schoolFeedback.announcements.status.${detailData.data.status}`) }}
              </Badge>
              <span class="text-sm text-slate-500 flex items-center">
                <Calendar class="w-4 h-4 mr-1" />
                {{ formatDate(detailData.data.created_at) }}
              </span>
              <Badge v-if="detailData.data.edited_after_publish_at" variant="warning">
                {{ t('schoolFeedback.announcements.board.editedAt', { date: formatDateTimeShort(detailData.data.edited_after_publish_at) }) }}
              </Badge>
            </div>
            <h2 class="text-xl font-semibold leading-tight tracking-tight wrap-break-word sm:text-2xl">{{ detailData.data.title }}</h2>
            <p class="flex items-center gap-2 text-sm text-slate-500 mt-2">
              <User class="w-4 h-4" /> {{ t('schoolFeedback.announcements.board.publishedBy', { name: detailData.data.creator?.full_name || t('common.roleType.admin') }) }}
            </p>
          </DialogHeader>
          
          <div class="py-4 border-y">
            <p class="whitespace-pre-wrap wrap-break-word text-sm text-slate-700 leading-relaxed sm:text-base">{{ detailData.data.content }}</p>
          </div>
          
          <div class="mt-4" v-if="detailData.data.majors?.length">
            <p class="text-sm font-semibold mb-2">{{ t('schoolFeedback.announcements.board.targetMajors') }}</p>
            <div class="flex flex-wrap gap-2">
              <Badge variant="outline" v-for="major in detailData.data.majors" :key="major.id">
                {{ major.name }}
              </Badge>
            </div>
          </div>
          
          <DialogFooter class="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div v-if="detailData.data.attachments.length > 0" class="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap">
              <FileAttachmentLink
                v-for="file in detailData.data.attachments"
                :key="file.id"
                :file="file"
                :gallery="detailData.data.attachments"
                :label="file.file_name || t('schoolFeedback.announcements.board.downloadAttachment')"
              />
            </div>
            <div v-else></div>
            
            <Button variant="outline" class="w-full sm:w-auto" @click="isDialogOpen = false">
              <X class="w-4 h-4" />
              {{ t('ui.dialog.close') }}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>





