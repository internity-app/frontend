<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import PlatformAnnouncementForm from './_components/PlatformAnnouncementForm.vue';
import { useCreatePlatformAnnouncementMutation } from '@/hooks/Platform/Announcements/platformAnnouncement.mutations';
import { Megaphone } from '@lucide/vue';
import type { StorePlatformAnnouncementPayload } from '@/types/Platform/Announcements/platformAnnouncement';

const router = useRouter();
const { t } = useI18n();
const { mutate: createAnnouncement, isPending } = useCreatePlatformAnnouncementMutation();

const handleSubmit = (payload: StorePlatformAnnouncementPayload) => {
  createAnnouncement(payload, {
    onSuccess: () => {
      router.push({ name: 'platform.announcements.index' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.announcements.create.title')"
      :subtitle="t('platform.announcements.create.subtitle')"
      backUrl="/dashboard/platform/announcements"
      :icon="Megaphone"
    />

    <PlatformAnnouncementForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
