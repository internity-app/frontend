<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import PlatformAnnouncementForm from './_components/PlatformAnnouncementForm.vue';
import { usePlatformAnnouncementDetailQuery } from '@/hooks/Platform/Announcements/platformAnnouncement.queries';
import { useUpdatePlatformAnnouncementMutation } from '@/hooks/Platform/Announcements/platformAnnouncement.mutations';
import { Megaphone, Loader2 } from '@lucide/vue';
import type { UpdatePlatformAnnouncementPayload } from '@/types/Platform/Announcements/platformAnnouncement';

const router = useRouter();
const route = useRoute();
const { t } = useI18n();
const id = route.params.id as string;

const { data: announcementData, isLoading: isLoadingData } = usePlatformAnnouncementDetailQuery(id);
const announcement = computed(() => announcementData.value?.data ?? null);
const { mutate: updateAnnouncement, isPending } = useUpdatePlatformAnnouncementMutation();

const handleSubmit = (payload: UpdatePlatformAnnouncementPayload) => {
  updateAnnouncement({ id, payload }, {
    onSuccess: () => {
      router.push({ name: 'platform.announcements.index' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.announcements.edit.title')"
      :subtitle="t('platform.announcements.edit.subtitle')"
      backUrl="/dashboard/platform/announcements"
      :icon="Megaphone"
    />

    <div v-if="isLoadingData" class="flex justify-center p-8">
      <Loader2 class="w-8 h-8 animate-spin text-muted-foreground" />
    </div>

    <div v-else-if="!announcement" class="p-12 text-center text-sm text-slate-500 bg-white rounded-md border shadow-sm">
      {{ t('platform.announcements.edit.notFound') }}
    </div>

    <PlatformAnnouncementForm
      v-else
      :key="announcement.id"
      :announcement="announcement"
      :is-pending="isPending"
      @submit="handleSubmit"
    />
  </div>
</template>
