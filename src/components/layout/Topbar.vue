<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Menu, User as UserIcon, Bell, LogOut, Megaphone, MessageSquare, Settings, ChevronDown, ArrowRight, CheckCheck, Search } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useLogoutMutation } from '@/hooks/Authentication/auth.mutations'
import { useNotificationsQuery, useUnreadCountQuery } from '@/hooks/Notifications/notification.queries'
import { useSchoolAnnouncementsQuery } from '@/hooks/School/Announcements/announcement.queries'
import { useBatchReadMutation } from '@/hooks/Notifications/notification.mutations'
import { useNotificationNavigation } from '@/composables/Notifications/useNotificationNavigation'
import { MENU_CONFIG } from '@/constants/menuConfig'
import { useChatRoomsInfiniteQuery } from '@/hooks/Chat/chat.queries'
import { flattenChatRooms } from '@/lib/chatCache'
import { formatChatListTime, getMessagePreview } from '@/lib/chat'
import ChatAvatar from '@/views/Dashboard/General/Chats/_components/ChatAvatar.vue'
import { resolveStorageUrl } from '@/lib/chat'
import { useSyncLocaleMutation } from '@/hooks/Authentication/settings.mutations'
import { currentLocale, setAppLocale, SUPPORTED_LOCALES } from '@/lib/locale'
import type { AppLocale } from '@/types/Authentication/Auth'
import { useGlobalSearchAccess } from '@/composables/Search/useGlobalSearchAccess'
import GlobalSearchDialog from './GlobalSearchDialog.vue'
import LocaleSwitcher from './LocaleSwitcher.vue'

defineEmits(['toggle-sidebar'])

const route = useRoute()
const { t } = useI18n()
const authStore = useAuthStore()
const { mutate: logout } = useLogoutMutation()
const { mutate: syncLocale } = useSyncLocaleMutation()
const { canSearch } = useGlobalSearchAccess()

// Di layar kecil pilihan bahasa pindah ke menu profil supaya header tidak penuh.
const selectLocale = (locale: AppLocale) => {
  if (locale === currentLocale.value) return
  setAppLocale(locale)
  syncLocale(locale)
}

import type { AppNotification } from '@/types/Notifications/notification'

const notificationFilters = ref({ page: 1, per_page: 5 })
const { data: notificationsData, isLoading: isLoadingNotifications } = useNotificationsQuery(notificationFilters)
const { data: unreadCountData } = useUnreadCountQuery()

const announcementFilters = ref({ page: 1 })
const { data: announcementsData, isLoading: isLoadingAnnouncements } = useSchoolAnnouncementsQuery(announcementFilters, { enabled: computed(() => authStore.hasPermission('announcements:read')) })
const announcements = computed(() => (announcementsData.value?.data?.data || []).slice(0, 3))

const { mutate: markAllAsRead, isPending: isMarkingAllRead } = useBatchReadMutation()

const unreadCount = computed(() => unreadCountData.value?.data?.unread_count || 0)
const notifications = computed(() => notificationsData.value?.data?.data || [])
const { handleNotificationClick: navigateToNotificationTarget } = useNotificationNavigation()

const handleNotificationClick = (notification: AppNotification) => {
  notificationsOpen.value = false
  navigateToNotificationTarget(notification)
}

const handleMarkAllRead = () => {
  if (unreadCount.value > 0) {
    markAllAsRead({ all: true })
  }
}

const dropdownOpen = ref(false)
const announcementsOpen = ref(false)
const chatOpen = ref(false)
const searchOpen = ref(false)
const notificationsOpen = ref(false)

const headerActionsRef = ref<HTMLElement | null>(null)

const handleClickOutside = (event: MouseEvent) => {
  if (headerActionsRef.value && !headerActionsRef.value.contains(event.target as Node)) {
    dropdownOpen.value = false
    announcementsOpen.value = false
    chatOpen.value = false
    notificationsOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('mousedown', handleClickOutside)
})

const roleName = computed(() => {
  if (!authStore.user?.roles || authStore.user.roles.length === 0) return t('layout.topbar.defaultUser')
  const role = authStore.user.roles[0]
  return typeof role === 'string' ? role : role.name
})

const breadcrumbs = computed(() => {
  const path = route.path
  if (!path || path === "/dashboard") return [{ name: t('menu.dashboard') }]

  for (const menu of MENU_CONFIG) {
    if (menu.href && path.startsWith(menu.href) && menu.href !== "/dashboard") {
      return [{ name: t(menu.name) }]
    }
    if (menu.subItems) {
      const sortedSubs = [...menu.subItems].sort((a, b) => (b.href?.length || 0) - (a.href?.length || 0))
      for (const sub of sortedSubs) {
        if (sub.href && path.startsWith(sub.href)) {
          let suffix = ""
          if (path.endsWith("/create")) suffix = ` / ${t('menu.breadcrumb.create')}`
          else if (path.endsWith("/edit")) suffix = ` / ${t('menu.breadcrumb.edit')}`
          else if (path.includes("/view") || path.match(/\/\d+$/)) suffix = ` / ${t('menu.breadcrumb.detail')}`
          return [{ name: t(menu.name) }, { name: t(sub.name) + suffix }]
        }
      }
    }
  }
  return [{ name: t('menu.dashboard') }]
})

const handleLogout = () => {
  dropdownOpen.value = false
  logout()
}

const canAccessChat = computed(() => !!authStore.user)

const chatRoomFilters = ref({ filter: 'all' as const })
const { data: chatRoomsData } = useChatRoomsInfiniteQuery(chatRoomFilters, canAccessChat)
const allChatRooms = computed(() => flattenChatRooms(chatRoomsData.value))
const recentChatRooms = computed(() => allChatRooms.value.slice(0, 5))
const chatUnreadCount = computed(() => allChatRooms.value.reduce((total, room) => total + (room.is_muted ? 0 : room.unread_count), 0))
const canReadAnnouncements = computed(() => authStore.hasPermission("announcements:read"))

const userAvatarUrl = computed(() => resolveStorageUrl(authStore.user?.avatar))
const failedAvatarUrl = ref<string | null>(null)
</script>

<template>
  <header class="relative z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-6 shadow-sm">
    <div class="flex items-center gap-2.5 md:gap-4 overflow-hidden pr-2">
      <Button variant="ghost" size="icon" class="shrink-0 md:hidden" @click="$emit('toggle-sidebar')">
        <Menu class="size-5" />
      </Button>

      <div class="hidden md:flex items-center gap-6 pl-2">
        <div class="animate-in slide-in-from-left-4 fade-in duration-300">
          <h2 class="text-sm font-bold text-navy-internity flex items-center gap-2 tracking-tight">
            <template v-for="(crumb, idx) in breadcrumbs" :key="idx">
              <span v-if="idx > 0" class="text-slate-200 font-medium mx-1">/</span>
              <span :class="idx === breadcrumbs.length - 1 ? 'text-navy-internity' : 'text-slate-500 font-medium'">
                {{ crumb.name }}
              </span>
            </template>
          </h2>
        </div>
      </div>
    </div>

    <div ref="headerActionsRef" class="relative ml-auto flex items-center gap-2 sm:gap-3 shrink-0">
      <div class="hidden sm:block">
        <LocaleSwitcher variant="compact" />
      </div>

      <Button
        v-if="canSearch"
        type="button"
        variant="outline"
        size="icon"
        class="rounded-full md:size-10"
        :title="t('layout.topbar.search')"
        @click="searchOpen = true"
      >
        <Search class="size-4.5" />
      </Button>

      <div v-if="canAccessChat" class="relative">
        <Button
          :variant="chatOpen ? 'tealOutline' : 'outline'"
          size="icon"
          class="relative rounded-full md:size-10"
          :title="t('layout.topbar.chat')"
          @click="chatOpen = !chatOpen; announcementsOpen = false; notificationsOpen = false; dropdownOpen = false"
        >
          <MessageSquare class="size-4.5" />
          <span
            v-if="chatUnreadCount > 0"
            class="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-internity px-1 text-xs font-bold text-white"
          >
            {{ chatUnreadCount > 99 ? '99+' : chatUnreadCount }}
          </span>
        </Button>

        <transition
          enter-active-class="transition ease-out duration-200"
          enter-from-class="transform opacity-0 scale-95 -translate-y-2"
          enter-to-class="transform opacity-100 scale-100 translate-y-0"
          leave-active-class="transition ease-in duration-150"
          leave-from-class="transform opacity-100 scale-100 translate-y-0"
          leave-to-class="transform opacity-0 scale-95 -translate-y-2"
        >
          <div v-if="chatOpen" class="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-full mt-2 sm:w-80 md:w-96 origin-top-right rounded-xl border border-slate-200 bg-white p-4 shadow-xl z-50">
              <div class="flex items-center justify-between pb-3 border-b border-slate-200">
                <div class="flex items-center gap-2">
                  <div class="p-1.5 rounded-lg bg-slate-50 text-teal-internity">
                    <MessageSquare :size="16" />
                  </div>
                  <div>
                    <h4 class="font-bold text-navy-internity text-sm">{{ t('layout.topbar.chat') }}</h4>
                  </div>
                </div>
              </div>
              <div v-if="recentChatRooms.length === 0" class="py-6 text-center text-xs text-slate-500 italic">
                {{ t('layout.topbar.chatEmpty') }}
              </div>
              <div v-else class="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                <Button
                  v-for="room in recentChatRooms"
                  :key="room.id"
                  type="button"
                  variant="ghost"
                  class="h-auto w-full justify-start gap-3 rounded-none px-1 py-2.5 font-normal"
                  @click="chatOpen = false; $router.push({ name: 'general.chats', params: { roomId: room.id } })"
                >
                  <ChatAvatar :name="room.name" :src="room.avatar" :is-group="room.type === 'group'" size="sm" />
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center justify-between gap-2">
                      <p class="truncate text-xs font-semibold text-navy-internity">{{ room.name }}</p>
                      <span class="shrink-0 text-xs text-slate-400">{{ formatChatListTime(room.last_message?.created_at) }}</span>
                    </div>
                    <div class="flex items-center justify-between gap-2">
                      <p class="truncate text-xs text-slate-500">{{ getMessagePreview(room.last_message) }}</p>
                      <span v-if="room.unread_count > 0" class="shrink-0 rounded-full bg-teal-internity px-1.5 text-xs font-bold text-white">{{ room.unread_count }}</span>
                    </div>
                  </div>
                </Button>
              </div>
              <div class="pt-2 border-t border-slate-200">
                <Button variant="navy" class="w-full" @click="chatOpen = false; $router.push('/dashboard/general/chats')">
                  {{ t('layout.topbar.chatOpenPage') }}
                  <ArrowRight class="size-3.5" />
                </Button>
              </div>
            </div>
          </transition>
        </div>

        <div v-if="canReadAnnouncements" class="relative">
          <Button
            :variant="announcementsOpen ? 'tealOutline' : 'outline'"
            size="icon"
            class="relative rounded-full md:size-10"
            :title="t('layout.topbar.announcements')"
            @click="announcementsOpen = !announcementsOpen; chatOpen = false; notificationsOpen = false; dropdownOpen = false"
          >
            <Megaphone class="size-4.5" />
          </Button>
  
          <transition
            enter-active-class="transition ease-out duration-200"
            enter-from-class="transform opacity-0 scale-95 -translate-y-2"
            enter-to-class="transform opacity-100 scale-100 translate-y-0"
            leave-active-class="transition ease-in duration-150"
            leave-from-class="transform opacity-100 scale-100 translate-y-0"
            leave-to-class="transform opacity-0 scale-95 -translate-y-2"
          >
            <div v-if="announcementsOpen" class="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-full mt-2 sm:w-80 md:w-96 origin-top-right rounded-xl border border-slate-200 bg-white p-4 shadow-xl z-50">
              <div class="flex items-center justify-between pb-3 border-b border-slate-200">
                <div class="flex items-center gap-2">
                  <div class="p-1.5 rounded-lg bg-slate-50 text-amber-600">
                    <Megaphone :size="16" />
                  </div>
                  <div>
                    <h4 class="font-bold text-navy-internity text-sm">{{ t('layout.topbar.announcementsTitle') }}</h4>
                  </div>
                </div>
              </div>
              <div class="py-2 max-h-80 overflow-y-auto">
                <div v-if="isLoadingAnnouncements" class="py-4 text-center text-xs text-slate-500">
                  {{ t('layout.topbar.announcementsLoading') }}
                </div>
                <div v-else-if="announcements.length === 0" class="py-6 text-center text-xs text-slate-500 italic">
                  {{ t('layout.topbar.announcementsEmpty') }}
                </div>
                <div v-else class="space-y-1">
                  <div 
                    v-for="ann in announcements" 
                    :key="ann.id"
                    @click="announcementsOpen = false; $router.push('/dashboard/announcements')"
                    class="px-3 py-2.5 rounded-lg transition cursor-pointer border-transparent hover:bg-slate-50 border-l-2"
                  >
                    <div class="flex justify-between items-center mb-0.5">
                      <h5 class="text-xs font-bold text-navy-internity line-clamp-1 pr-2">{{ ann.title }}</h5>
                      <Badge variant="secondary" class="whitespace-nowrap">
                        {{ ann.type === 'vacancy' ? t('layout.topbar.announcementTypeVacancy') : t('layout.topbar.announcementTypeAnnouncement') }}
                      </Badge>
                    </div>
                    <p class="text-xs text-slate-500 line-clamp-2 leading-relaxed">{{ t('layout.topbar.announcementHint') }}</p>
                  </div>
                </div>
              </div>
              <div class="pt-2 border-t border-slate-200">
                <Button variant="navy" class="w-full" @click="announcementsOpen = false; $router.push('/dashboard/announcements')">
                  {{ t('layout.topbar.announcementsAll') }}
                  <ArrowRight class="size-3.5" />
                </Button>
              </div>
            </div>
          </transition>
        </div>

      <div class="relative">
        <Button
          :variant="notificationsOpen ? 'tealOutline' : 'outline'"
          size="icon"
          class="relative rounded-full md:size-10"
          :title="t('layout.topbar.notifications')"
          @click="notificationsOpen = !notificationsOpen; chatOpen = false; announcementsOpen = false; dropdownOpen = false"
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
          <div v-if="notificationsOpen" class="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-full mt-2 sm:w-80 md:w-96 origin-top-right rounded-xl border border-slate-200 bg-white p-4 shadow-xl z-50">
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
                v-if="unreadCount > 0"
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
              <Button variant="navy" class="w-full" @click="notificationsOpen = false; $router.push('/dashboard/system/notifications')">
                {{ t('layout.topbar.notificationsAll') }}
                <ArrowRight class="size-3.5" />
              </Button>
            </div>
          </div>
        </transition>
      </div>

      <div class="hidden sm:block h-8 w-px bg-slate-200 mx-1"></div>

      <div class="relative">
        <Button
          variant="ghost"
          class="relative z-30 h-auto gap-2 p-1.5 font-normal sm:gap-3 sm:p-2"
          @click="dropdownOpen = !dropdownOpen; chatOpen = false; announcementsOpen = false; notificationsOpen = false"
        >
          <div class="flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 shrink-0 overflow-hidden">
            <img
              v-if="userAvatarUrl && userAvatarUrl !== failedAvatarUrl"
              :src="userAvatarUrl"
              :alt="t('settings.profilePhotoAlt')"
              class="h-full w-full object-cover"
              @error="failedAvatarUrl = userAvatarUrl"
            />
            <UserIcon v-else class="size-5.5 md:size-6" />
          </div>
  
          <div class="hidden text-left md:block">
            <p class="text-sm font-bold text-navy-internity leading-tight">
              {{ authStore.user?.full_name || t('layout.topbar.defaultUser') }}
            </p>
            <p class="text-xs text-slate-500 mt-0.5 capitalize">
              {{ roleName }}
            </p>
          </div>

          <ChevronDown
            :class="['size-3.5 text-slate-500 hidden md:block transition-transform duration-200', dropdownOpen ? 'rotate-180' : 'rotate-0']"
          />
        </Button>

        <transition
          enter-active-class="transition ease-out duration-200"
          enter-from-class="transform opacity-0 scale-95 -translate-y-2"
          enter-to-class="transform opacity-100 scale-100 translate-y-0"
          leave-active-class="transition ease-in duration-150"
          leave-from-class="transform opacity-100 scale-100 translate-y-0"
          leave-to-class="transform opacity-0 scale-95 -translate-y-2"
        >
          <div v-if="dropdownOpen" class="absolute right-0 top-full mt-1.5 w-48 sm:w-52 origin-top-right rounded-lg border border-slate-200 bg-white p-1.5 shadow-xl z-50">
            <div class="px-3 py-2 border-b border-slate-200 md:hidden mb-1">
              <p class="text-sm font-bold text-navy-internity leading-tight truncate">
                {{ authStore.user?.full_name || t('layout.topbar.defaultUser') }}
              </p>
              <p class="text-xs text-slate-500 mt-0.5 truncate capitalize">
                {{ roleName }}
              </p>
            </div>
  
            <div class="space-y-0.5">
              <Button variant="ghost" class="w-full justify-start" @click="$router.push('/dashboard/system/notifications'); dropdownOpen = false">
                <Bell class="size-3.5" />
                {{ t('layout.topbar.notifications') }}
              </Button>

              <Button variant="ghost" class="w-full justify-start" @click="$router.push('/dashboard/system/settings'); dropdownOpen = false">
                <Settings class="size-3.5" />
                {{ t('layout.topbar.profileSettings') }}
              </Button>
  
              <div class="flex items-center justify-between gap-2 px-3 py-2 sm:hidden">
                <span class="text-xs font-medium text-slate-500">{{ t('common.language.label') }}</span>
                <div class="flex rounded-md border border-slate-200 p-0.5">
                  <Button
                    v-for="locale in SUPPORTED_LOCALES"
                    :key="locale"
                    type="button"
                    :variant="currentLocale === locale ? 'navy' : 'ghost'"
                    size="xs"
                    class="uppercase"
                    @click="selectLocale(locale)"
                  >
                    {{ locale }}
                  </Button>
                </div>
              </div>

              <div class="h-px bg-slate-200 my-1"></div>

              <Button variant="destructive" class="w-full justify-start" @click="handleLogout">
                <LogOut class="size-3.5" />
                {{ t('layout.topbar.logout') }}
              </Button>
            </div>
          </div>
        </transition>
      </div>

    </div>
  </header>

  <GlobalSearchDialog v-model:open="searchOpen" />
</template>





