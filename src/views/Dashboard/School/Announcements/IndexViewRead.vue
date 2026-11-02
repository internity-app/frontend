<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useSchoolAnnouncementsQuery, useSchoolAnnouncementDetailQuery } from '@/hooks/School/Announcements/announcement.queries';
import { Megaphone, Calendar, User, Download, Loader2, ChevronLeft, ChevronRight, X } from 'lucide-vue-next';

const { t } = useI18n();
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
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolFeedback.announcements.board.title')"
      :subtitle="t('schoolFeedback.announcements.board.subtitle')"
      :icon="Megaphone"
    />

    <div v-if="isLoading" class="flex justify-center p-12">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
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
            <Badge :variant="announcement.type === 'vacancy' ? 'teal' : 'navy'">
              {{ announcement.type === 'vacancy' ? t('schoolFeedback.announcements.type.vacancy') : t('schoolFeedback.announcements.type.announcement') }}
            </Badge>
            <span class="text-xs text-slate-500 flex items-center">
              <Calendar class="w-3 h-3 mr-1" />
              {{ formatDate(announcement.created_at) }}
            </span>
          </div>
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
          <div v-if="announcement.attachments.length > 0" class="flex items-center text-teal-600">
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
          <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
        </div>
        
        <div v-else-if="detailData?.data">
          <DialogHeader class="mb-4">
            <div class="flex flex-wrap items-center gap-2 mb-3">
              <Badge :variant="detailData.data.type === 'vacancy' ? 'teal' : 'navy'">
                {{ detailData.data.type === 'vacancy' ? t('schoolFeedback.announcements.type.vacancy') : t('schoolFeedback.announcements.type.announcement') }}
              </Badge>
              <span class="text-sm text-slate-500 flex items-center">
                <Calendar class="w-4 h-4 mr-1" />
                {{ formatDate(detailData.data.created_at) }}
              </span>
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
              <a
                v-for="file in detailData.data.attachments"
                :key="file.id"
                :href="file.file_path"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex max-w-full items-center justify-center gap-2 rounded-md text-sm font-medium ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-slate-900 text-slate-50 hover:bg-slate-900/90 h-10 px-4 py-2"
              >
                <Download class="w-4 h-4 shrink-0" />
                <span class="truncate">{{ file.file_name || t('schoolFeedback.announcements.board.downloadAttachment') }}</span>
              </a>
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





