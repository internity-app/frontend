<script setup lang="ts">
import { computed, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDateTime } from '@/lib/date';
import { Info, Megaphone, TriangleAlert, Wrench, X, ExternalLink, RefreshCw, LogOut, Siren } from '@lucide/vue';
import { useActivePlatformAnnouncementQuery } from '@/hooks/Platform/Announcements/platformAnnouncement.queries';
import { useMarkPlatformAnnouncementReadMutation } from '@/hooks/Platform/Announcements/platformAnnouncement.mutations';
import { useLogoutMutation } from '@/hooks/Authentication/auth.mutations';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { PlatformAnnouncementSeverity, PlatformAnnouncementType } from '@/types/Platform/Announcements/platformAnnouncement';

const { t } = useI18n();

const { data, refetch, isFetching } = useActivePlatformAnnouncementQuery();
const { mutate: markAsRead, isPending: isMarking } = useMarkPlatformAnnouncementReadMutation();
const { mutate: logout, isPending: isLoggingOut } = useLogoutMutation();

const announcement = computed(() => data.value?.data ?? null);

const isBlockingForUser = computed(() => !!announcement.value?.is_blocking_for_user);

const showBanner = computed(() => !!announcement.value && !isBlockingForUser.value && !announcement.value.is_read);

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

const SEVERITY_THEMES: Record<PlatformAnnouncementSeverity, { box: string; tile: string }> = {
  info: { box: 'border-sky-200 bg-sky-50 text-sky-900', tile: 'bg-sky-100 text-sky-600' },
  warning: { box: 'border-amber-200 bg-amber-50 text-amber-900', tile: 'bg-amber-100 text-amber-600' },
  critical: { box: 'border-red-200 bg-red-50 text-red-900', tile: 'bg-red-100 text-red-600' },
};

const theme = computed(() => SEVERITY_THEMES[announcement.value?.severity ?? 'info']);
const typeIcon = computed(() => (announcement.value ? TYPE_ICONS[announcement.value.type] : Megaphone));
const severityIcon = computed(() => SEVERITY_ICONS[announcement.value?.severity ?? 'info']);

const periodText = computed(() => {
  const ends = formatDateTime(announcement.value?.ends_at);
  return ends ? t('layout.announcementBanner.validUntil', { date: ends }) : '';
});

const handleDismiss = () => {
  if (announcement.value) markAsRead(announcement.value.id);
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
      <div class="mx-auto flex size-16 items-center justify-center rounded-full" :class="theme.tile">
        <component :is="typeIcon" class="size-8" />
      </div>
      <div class="space-y-2">
        <Badge variant="secondary">{{ typeLabel(announcement.type) }}</Badge>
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
    class="px-4 pt-4"
    :role="announcement.severity === 'critical' ? 'alert' : 'status'"
  >
    <div class="flex items-start gap-3 rounded-2xl border p-4 shadow-sm md:gap-4 md:px-5" :class="theme.box">
      <span class="flex size-10 shrink-0 items-center justify-center rounded-xl" :class="theme.tile">
        <component :is="severityIcon" class="size-5" />
      </span>

      <div class="min-w-0 flex-1 space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <p class="text-sm font-bold md:text-base">{{ announcement.title }}</p>
          <Badge variant="secondary" class="bg-white/70">{{ typeLabel(announcement.type) }}</Badge>
          <Badge v-if="announcement.is_blocking" variant="destructive">{{ t('layout.announcementBanner.blocking') }}</Badge>
        </div>
        <p class="text-sm whitespace-pre-line opacity-90">{{ announcement.message }}</p>
        <p v-if="periodText" class="text-xs opacity-70">{{ periodText }}</p>
        <div v-if="announcement.action_url" class="pt-1">
          <Button as-child size="sm" variant="outline" class="bg-white/70">
            <a :href="announcement.action_url" target="_blank" rel="noopener noreferrer">
              <ExternalLink class="w-4 h-4" />
              {{ announcement.action_label || t('layout.announcementBanner.readMore') }}
            </a>
          </Button>
        </div>
      </div>

      <Button size="icon" variant="ghost" class="shrink-0" :title="t('layout.announcementBanner.close')" :aria-label="t('layout.announcementBanner.close')" :disabled="isMarking" @click="handleDismiss">
        <X class="w-4 h-4" />
      </Button>
    </div>
  </div>
</template>
