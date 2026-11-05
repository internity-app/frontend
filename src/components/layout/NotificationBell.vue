<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Bell, ArrowRight, CheckCheck } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useNotificationsQuery, useUnreadCountQuery } from '@/hooks/Notifications/notification.queries'
import { useBatchReadMutation } from '@/hooks/Notifications/notification.mutations'
import { useNotificationNavigation } from '@/composables/Notifications/useNotificationNavigation'
import type { AppNotification } from '@/types/Notifications/notification'

const emit = defineEmits<{ (e: 'opened'): void }>()
const open = defineModel<boolean>('open', { default: false })

const { t } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const canUpdate = computed(() => authStore.hasPermission('auth:update'))

const notificationFilters = ref({ page: 1, per_page: 5 })
const { data: notificationsData, isLoading: isLoadingNotifications } = useNotificationsQuery(notificationFilters)
const { data: unreadCountData } = useUnreadCountQuery()
const { mutate: markAllAsRead, isPending: isMarkingAllRead } = useBatchReadMutation()
const { handleNotificationClick: navigateToNotificationTarget } = useNotificationNavigation()

const unreadCount = computed(() => unreadCountData.value?.data?.unread_count || 0)
const notifications = computed(() => notificationsData.value?.data?.data || [])

const toggle = () => {
  open.value = !open.value
  if (open.value) emit('opened')
}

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
      :variant="open ? 'tealOutline' : 'outline'"
      size="icon"
      class="relative rounded-full md:size-10"
      :title="t('layout.topbar.notifications')"
      @click="toggle"
    >
      <Bell class="size-4.5" />
      <Badge v-if="unreadCount > 0" variant="destructive" class="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-xs font-bold scale-75">
        {{ unreadCount > 99 ? '99+' : unreadCount }}
      </Badge>
    </Button>

    <transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="transform opacity-0 scale-95 -translate-y-2"
      enter-to-class="transform opacity-100 scale-100 translate-y-0"
      leave-active-class="transition ease-in duration-150"
      leave-from-class="transform opacity-100 scale-100 translate-y-0"
      leave-to-class="transform opacity-0 scale-95 -translate-y-2"
    >
      <div v-if="open" class="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-18 sm:top-full mt-2 sm:w-80 md:w-96 origin-top-right rounded-xl border border-slate-200 bg-white p-4 shadow-xl z-50">
        <div class="flex items-center justify-between pb-3 border-b border-slate-200">
          <div class="flex items-center gap-2">
            <div class="p-1.5 rounded-lg bg-slate-50 text-teal-internity">
              <Bell :size="16" />
            </div>
            <div>
              <h4 class="font-bold text-navy-internity text-sm">{{ t('layout.topbar.notifications') }}</h4>
              <p class="text-xs text-slate-500">
                {{ unreadCount > 0 ? t('layout.topbar.unread', { count: unreadCount }) : t('layout.topbar.allRead') }}
              </p>
            </div>
          </div>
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
        </div>

        <div class="py-2 max-h-80 overflow-y-auto">
          <div v-if="isLoadingNotifications" class="py-4 text-center text-xs text-slate-500">
            {{ t('layout.topbar.notificationsLoading') }}
          </div>
          <div v-else-if="notifications.length === 0" class="py-6 text-center text-xs text-slate-500 italic">
            {{ t('layout.topbar.notificationsEmpty') }}
          </div>
          <div v-else class="space-y-1">
            <div
              v-for="notif in notifications"
              :key="notif.id"
              @click="handleNotificationClick(notif)"
              :class="[
                'px-3 py-2.5 rounded-lg transition cursor-pointer border-l-2',
                notif.is_read ? 'border-transparent hover:bg-slate-50' : 'border-teal-internity bg-slate-50 hover:bg-slate-100'
              ]"
            >
              <h5 class="text-xs font-bold text-navy-internity mb-0.5 line-clamp-1">{{ notif.title }}</h5>
              <p class="text-xs text-slate-500 line-clamp-2 leading-relaxed">{{ notif.content }}</p>
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-slate-200">
          <Button variant="navy" class="w-full" @click="goToAll">
            {{ t('layout.topbar.notificationsAll') }}
            <ArrowRight class="size-3.5" />
          </Button>
        </div>
      </div>
    </transition>
  </div>
</template>
