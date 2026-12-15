<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Bell, ArrowRight, CheckCheck } from '@lucide/vue'
import { useAuthStore } from '@/lib/stores/auth'
import { Button } from '@/components/ui/button'
import { stripNotificationLinks } from '@/lib/domain/notification'
import { useNotificationsQuery, useUnreadCountQuery } from '@/hooks/Notifications/notification.queries'
import { useBulkReadMutation } from '@/hooks/Notifications/notification.mutations'
import { useNotificationNavigation } from '@/composables/Notifications/useNotificationNavigation'
import type { AppNotification } from '@/types/Notifications/notification'
import TopbarPanel from './TopbarPanel.vue'

const open = defineModel<boolean>('open', { default: false })

const { t } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const canUpdate = computed(() => authStore.hasPermission('auth:update'))

const notificationFilters = ref({ page: 1, per_page: 5 })
const { data: notificationsData, isLoading: isLoadingNotifications } = useNotificationsQuery(notificationFilters, open)
const { data: unreadCountData } = useUnreadCountQuery()
const { mutate: markAllAsRead, isPending: isMarkingAllRead } = useBulkReadMutation()
const { handleNotificationClick: navigateToNotificationTarget } = useNotificationNavigation()

const unreadCount = computed(() => unreadCountData.value?.data?.unread_count || 0)
const notifications = computed(() => notificationsData.value?.data?.data || [])

const handleNotificationClick = (notification: AppNotification) => {
  open.value = false
  navigateToNotificationTarget(notification)
}

const handleMarkAllRead = () => {
  if (unreadCount.value > 0) {
    markAllAsRead({ all: true })
  }
}

const goToAll = () => {
  open.value = false
  router.push('/dashboard/system/notifications')
}
</script>

<template>
  <div class="relative">
    <Button
      :variant="open ? 'tealOutline' : 'ghost'"
      size="icon"
      class="relative rounded-full md:size-10"
      :title="t('layout.topbar.notifications')"
      :aria-expanded="open"
      @click="open = !open"
    >
      <Bell class="size-4.5" />
      <span
        v-if="unreadCount > 0"
        class="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-bold text-white ring-2 ring-white"
      >
        {{ unreadCount > 99 ? '99+' : unreadCount }}
      </span>
    </Button>

    <TopbarPanel
      :open="open"
      :icon="Bell"
      :title="t('layout.topbar.notifications')"
      :subtitle="unreadCount > 0 ? t('layout.topbar.unread', { count: unreadCount }) : t('layout.topbar.allRead')"
    >
      <template #action>
        <Button
          v-if="canUpdate && unreadCount > 0"
          variant="link"
          size="xs"
          :disabled="isMarkingAllRead"
          @click="handleMarkAllRead"
        >
          <CheckCheck class="size-3.5" />
          {{ t('layout.topbar.markRead') }}
        </Button>
      </template>

      <div v-if="isLoadingNotifications" class="py-6 text-center text-xs text-slate-500">
        {{ t('layout.topbar.notificationsLoading') }}
      </div>
      <div v-else-if="notifications.length === 0" class="py-8 text-center text-xs text-slate-500">
        {{ t('layout.topbar.notificationsEmpty') }}
      </div>
      <ul v-else class="divide-y divide-slate-100">
        <li v-for="notif in notifications" :key="notif.id">
          <button
            type="button"
            :class="['flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50', notif.is_read ? '' : 'bg-slate-50/60']"
            @click="handleNotificationClick(notif)"
          >
            <span :class="['mt-1.5 size-2 shrink-0 rounded-full', notif.is_read ? 'bg-transparent' : 'bg-teal-internity']" />
            <span class="min-w-0 flex-1">
              <span class="line-clamp-1 block text-xs font-bold text-navy-internity">{{ notif.title }}</span>
              <span class="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-slate-500">{{ stripNotificationLinks(notif.content) }}</span>
            </span>
          </button>
        </li>
      </ul>

      <template #footer>
        <Button variant="tealOutline" class="w-full" @click="goToAll">
          {{ t('layout.topbar.notificationsAll') }}
          <ArrowRight class="size-3.5" />
        </Button>
      </template>
    </TopbarPanel>
  </div>
</template>
