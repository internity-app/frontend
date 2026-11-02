<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Menu, User as UserIcon, Bell, LogOut, MessageSquare, Settings, ChevronDown, ArrowRight, CircleHelp } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { Button } from '@/components/ui/button'
import { useLogoutMutation } from '@/hooks/Authentication/auth.mutations'
import { MENU_CONFIG } from '@/constants/menuConfig'
import { useChatRoomsInfiniteQuery } from '@/hooks/Chat/chat.queries'
import { flattenChatRooms, formatChatListTime, getMessagePreview } from '@/lib/chat'
import ChatAvatar from '@/views/Dashboard/General/Chats/_components/ChatAvatar.vue'
import { resolveStorageUrl } from '@/lib/file'
import { useSyncLocaleMutation } from '@/hooks/Authentication/settings.mutations'
import { currentLocale, setAppLocale, SUPPORTED_LOCALES } from '@/lib/locale'
import { useGuidedTour } from '@/composables/Tour/useGuidedTour'
import type { AppLocale } from '@/types/Authentication/Auth'
import LocaleSwitcher from './LocaleSwitcher.vue'
import NotificationBell from './NotificationBell.vue'
import AnnouncementBell from './AnnouncementBell.vue'

defineEmits(['toggle-sidebar'])

const route = useRoute()
const { t } = useI18n()
const authStore = useAuthStore()
const { mutate: logout } = useLogoutMutation()
const { mutate: syncLocale } = useSyncLocaleMutation()
const { hasLayoutTour, startLayoutTour } = useGuidedTour()

// Di layar kecil pilihan bahasa pindah ke menu profil supaya header tidak penuh.
const selectLocale = (locale: AppLocale) => {
  if (locale === currentLocale.value) return
  setAppLocale(locale)
  if (authStore.hasPermission('auth:update')) syncLocale(locale)
}

const dropdownOpen = ref(false)
const announcementsOpen = ref(false)
const chatOpen = ref(false)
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
      <Button
        v-if="hasLayoutTour"
        type="button"
        variant="outline"
        size="icon"
        class="rounded-full md:size-10"
        data-tour="topbar-guide"
        :title="t('tour.ui.guide')"
        @click="startLayoutTour"
      >
        <CircleHelp class="size-4.5" />
      </Button>

      <div class="hidden sm:block" data-tour="topbar-language">
        <LocaleSwitcher variant="compact" />
      </div>

      <div v-if="canAccessChat" class="relative" data-tour="topbar-chat">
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

        <AnnouncementBell
          v-if="canReadAnnouncements"
          data-tour="topbar-announcements"
          v-model:open="announcementsOpen"
          @opened="chatOpen = false; notificationsOpen = false; dropdownOpen = false"
        />

      <NotificationBell
        v-if="authStore.hasPermission('auth:read')"
        data-tour="topbar-notifications"
        v-model:open="notificationsOpen"
        @opened="chatOpen = false; announcementsOpen = false; dropdownOpen = false"
      />

      <div class="hidden sm:block h-8 w-px bg-slate-200 mx-1"></div>

      <div class="relative" data-tour="topbar-profile">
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
              <Button v-if="authStore.hasPermission('auth:read')" variant="ghost" class="w-full justify-start" @click="$router.push('/dashboard/system/notifications'); dropdownOpen = false">
                <Bell class="size-3.5" />
                {{ t('layout.topbar.notifications') }}
              </Button>

              <Button v-if="authStore.hasPermission('auth:read') || authStore.user?.must_change_password" variant="ghost" class="w-full justify-start" @click="$router.push('/dashboard/system/settings'); dropdownOpen = false">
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
</template>





