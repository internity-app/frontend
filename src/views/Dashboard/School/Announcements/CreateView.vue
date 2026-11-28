<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import AnnouncementForm from './_components/AnnouncementForm.vue';
import { useCreateAnnouncementMutation } from '@/hooks/School/Announcements/announcement.mutations';
import { Megaphone } from '@lucide/vue';
import type { AnnouncementPayload } from '@/types/School/Announcements/announcement';

const { t } = useI18n();
const router = useRouter();
const { mutate: createAnnouncement, isPending } = useCreateAnnouncementMutation();

const handleSubmit = (payload: AnnouncementPayload) => {
  createAnnouncement(payload, {
    onSuccess: () => {
      router.push({ name: 'school.announcements' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolFeedback.announcements.create.title')"
      :subtitle="t('schoolFeedback.announcements.create.subtitle')"
      backUrl="/dashboard/school/announcements"
      :icon="Megaphone"
    />

    <AnnouncementForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
