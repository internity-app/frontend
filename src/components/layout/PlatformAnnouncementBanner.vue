<script setup lang="ts">
import { computed, ref, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { useIntervalFn } from '@vueuse/core';
import { formatDateTime } from '@/lib/date';
import { Info, Megaphone, TriangleAlert, Wrench, X, ExternalLink, RefreshCw, LogOut, Siren } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { useActivePlatformAnnouncementQuery } from '@/hooks/Platform/Announcements/platformAnnouncement.queries';
import { useMarkPlatformAnnouncementReadMutation } from '@/hooks/Platform/Announcements/platformAnnouncement.mutations';
import { useLogoutMutation } from '@/hooks/Authentication/auth.mutations';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { PlatformAnnouncementSeverity, PlatformAnnouncementType } from '@/types/Platform/Announcements/platformAnnouncement';

const REFRESH_INTERVAL_MS = 60 * 1000;

const { t } = useI18n();
const authStore = useAuthStore();
const dismissedAnnouncementId = ref<number | null>(null);

const { data, refetch, isFetching } = useActivePlatformAnnouncementQuery();
const { mutate: markAsRead, isPending: isMarking } = useMarkPlatformAnnouncementReadMutation();
const { mutate: logout, isPending: isLoggingOut } = useLogoutMutation();

useIntervalFn(() => {
  void refetch();
}, REFRESH_INTERVAL_MS);

const announcement = computed(() => data.value?.data ?? null);

/**
 * Admin pengelola pengumuman tidak boleh terkunci oleh pengumuman pemblokir yang ia kelola sendiri.
 */
const canManage = computed(() => authStore.hasPermission('platform-announcements:read'));
const isBlockingForUser = computed(() => !!announcement.value?.is_blocking && !canManage.value);

const isDismissed = computed(() => {
  if (!announcement.value) return true;
  return announcement.value.is_read || announcement.value.id === dismissedAnnouncementId.value;
});

const showBanner = computed(() => !!announcement.value && !isBlockingForUser.value && !isDismissed.value);

const typeLabel = (type: PlatformAnnouncementType) => t(`layout.announcementBanner.types.${type}`);

const TYPE_ICONS: Record<PlatformAnnouncementType, Component> = {
  maintenance: Wrench,
  incident: Siren,
  announcement: Megaphone,
};

const SEVERITY_ICONS: Record<PlatformAnnouncementSeverity, Component> = {
  info: Info,
  warning: TriangleAlert,
  critical: TriangleAlert,
};

const SEVERITY_THEMES: Record<PlatformAnnouncementSeverity, { container: string; icon: string }> = {
  info: { container: 'bg-blue-50 border-blue-200 text-blue-900', icon: 'text-blue-600' },
  warning: { container: 'bg-amber-50 border-amber-200 text-amber-900', icon: 'text-amber-600' },
  critical: { container: 'bg-red-50 border-red-200 text-red-900', icon: 'text-red-600' },
};

const theme = computed(() => SEVERITY_THEMES[announcement.value?.severity ?? 'info']);
const typeIcon = computed(() => (announcement.value ? TYPE_ICONS[announcement.value.type] : Megaphone));
const severityIcon = computed(() => SEVERITY_ICONS[announcement.value?.severity ?? 'info']);

const periodText = computed(() => {
  const ends = formatDateTime(announcement.value?.ends_at);
  return ends ? t('layout.announcementBanner.validUntil', { date: ends }) : '';
});

const handleDismiss = () => {
  if (announcement.value) {
    dismissedAnnouncementId.value = announcement.value.id;
    markAsRead(announcement.value.id);
  }
};
</script>

<template>
  <div
    v-if="announcement && isBlockingForUser"
    class="fixed inset-0 z-50 flex items-center justify-center bg-navy-internity/90 p-4"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="platform-announcement-title"
  >
    <div class="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-2xl space-y-5">
      <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full" :class="theme.container">
        <component :is="typeIcon" class="h-8 w-8" :class="theme.icon" />
      </div>
      <div class="space-y-2">
        <Badge variant="outline">{{ typeLabel(announcement.type) }}</Badge>
        <h2 id="platform-announcement-title" class="text-2xl font-bold text-navy-internity">{{ announcement.title }}</h2>
        <p class="text-sm text-slate-600 whitespace-pre-line">{{ announcement.message }}</p>
        <p v-if="periodText" class="text-xs text-slate-400">{{ periodText }}</p>
      </div>

      <div class="flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button v-if="announcement.action_url" as-child variant="navy">
          <a :href="announcement.action_url" target="_blank" rel="noopener noreferrer">
            <ExternalLink class="w-4 h-4" />
            {{ announcement.action_label || t('layout.announcementBanner.readMore') }}
          </a>
        </Button>
        <Button variant="outline" :disabled="isFetching" @click="refetch()">
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': isFetching }" />
          {{ t('layout.announcementBanner.checkAgain') }}
        </Button>
        <Button variant="outline" :disabled="isLoggingOut" @click="logout()">
          <LogOut class="w-4 h-4" />
          {{ t('layout.announcementBanner.logout') }}
        </Button>
      </div>
    </div>
  </div>

  <div
    v-else-if="announcement && showBanner"
    class="border-b px-4 py-3 sm:px-6"
    :class="theme.container"
    :role="announcement.severity === 'critical' ? 'alert' : 'status'"
  >
    <div class="flex items-start gap-3">
      <component :is="severityIcon" class="mt-0.5 h-5 w-5 shrink-0" :class="theme.icon" />

      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <p class="text-sm font-bold">{{ announcement.title }}</p>
          <Badge variant="outline">{{ typeLabel(announcement.type) }}</Badge>
          <Badge v-if="announcement.is_blocking" variant="destructive">{{ t('layout.announcementBanner.blocking') }}</Badge>
        </div>
        <p class="mt-0.5 text-sm whitespace-pre-line">{{ announcement.message }}</p>
        <p v-if="periodText" class="mt-1 text-xs opacity-80">{{ periodText }}</p>
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <Button v-if="announcement.action_url" as-child size="sm" variant="outline">
          <a :href="announcement.action_url" target="_blank" rel="noopener noreferrer">
            {{ announcement.action_label || t('layout.announcementBanner.readMore') }}
          </a>
        </Button>
        <Button size="icon" variant="ghost" :title="t('layout.announcementBanner.close')" :disabled="isMarking" @click="handleDismiss">
          <X class="w-4 h-4" />
        </Button>
      </div>
    </div>
  </div>
</template>
