<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
import AnnouncementForm from './_components/AnnouncementForm.vue';
import { useUpdateAnnouncementMutation } from '@/hooks/School/Announcements/announcement.mutations';
import { useSchoolAnnouncementDetailQuery } from '@/hooks/School/Announcements/announcement.queries';
import { Megaphone, Loader2 } from '@lucide/vue';
import type { AnnouncementPayload } from '@/types/School/Announcements/announcement';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const id = route.params.id as string;

const { data: detailData, isLoading: isLoadingDetail } = useSchoolAnnouncementDetailQuery(id);
const announcement = computed(() => detailData.value?.data ?? null);
const { mutate: updateAnnouncement, isPending } = useUpdateAnnouncementMutation();

const handleSubmit = (payload: AnnouncementPayload) => {
  updateAnnouncement({ id, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.announcements' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolFeedback.announcements.edit.title')"
      :subtitle="t('schoolFeedback.announcements.edit.subtitle')"
      backUrl="/dashboard/school/announcements"
      :icon="Megaphone"
    />

    <div v-if="isLoadingDetail" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <AnnouncementForm
      v-else-if="announcement"
      :key="announcement.id"
      :announcement="announcement"
      :is-pending="isPending"
      @submit="handleSubmit"
    />

    <DetailEmptyState
      v-else
      :icon="Megaphone"
      :title="t('schoolFeedback.announcements.edit.notFoundTitle')"
      :description="t('schoolFeedback.announcements.edit.notFoundDescription')"
    />
  </div>
</template>
