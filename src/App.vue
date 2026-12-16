<script setup lang="ts">
import { RouterView, useRoute, useRouter } from 'vue-router'
import { watch, onMounted } from 'vue'
import GlobalToastManager from '@/components/ui/Toast/GlobalToastManager.vue'
import GlobalConfirmDialog from '@/components/ui/dialog/GlobalConfirmDialog.vue'
import LoadingScreen from '@/components/shared/LoadingScreen.vue'
import { useAuthStore } from '@/lib/stores/auth'
import { isAppLocale, setAppLocale } from '@/lib/locale'
import { useRegisterDeviceTokenMutation } from '@/hooks/Notifications/notification.mutations'
import { useQueryClient } from '@tanstack/vue-query'
import { toast } from '@/lib/toast'
import { stripNotificationLinks } from '@/lib/domain/notification'
import { CHAT_QUERY_KEYS } from '@/hooks/Chat/chat.keys'
import { useSyncPageTitle } from '@/composables/Common/usePageTitle'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const { mutate: registerToken } = useRegisterDeviceTokenMutation()
const queryClient = useQueryClient()

useSyncPageTitle()

let isListeningForPush = false

/** Firebase and Echo are imported only after login so the landing and login pages do not download them. */
const initializeFCM = async () => {
  if (!authStore.isAuthenticated) return

  const { messaging, getToken, onMessage, rememberFcmToken, FCM_VAPID_KEY } = await import('@/lib/realtime')
  if (!messaging) return

  if (!isListeningForPush) {
    isListeningForPush = true
    onMessage(messaging, (payload) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] })

      if (payload.data?.type === 'chat') {
        queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms })
        const roomId = Number(payload.data.room_id)
        if (roomId) queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.messages(roomId) })
      }

      const title = payload.notification?.title || payload.data?.title
      const body = stripNotificationLinks(payload.notification?.body || payload.data?.body || payload.data?.content)
      if (title) {
        toast.info(body ? `${title}: ${body}` : title)
      }
    })
  }

  if (authStore.mustChangePassword) return

  if (typeof Notification !== 'undefined' && Notification.permission === 'denied') {
    return
  }

  try {
    const permission = await Notification.requestPermission()
    if (permission === 'granted') {
      const token = await getToken(messaging, { vapidKey: FCM_VAPID_KEY })

      if (token) {
        rememberFcmToken(token)
        registerToken({ fcm_token: token })
      }
    }
  } catch (error) {
    console.error('FCM initialization error:', error)
  }
}

onMounted(() => {
  initializeFCM()
})

watch(() => authStore.user?.locale, (locale) => {
  if (isAppLocale(locale)) setAppLocale(locale)
}, { immediate: true })

watch(() => authStore.isAuthenticated, (isAuth) => {
  if (isAuth) {
    initializeFCM()
    return
  }

  if (route.meta.requiresAuth) {
    router.replace({ name: 'login' })
  }
})

</script>

<template>
  <RouterView v-slot="{ Component, route: currentRoute }">
    <Transition name="page">
      <div v-if="Component" :key="currentRoute.matched[0]?.path ?? currentRoute.path">
        <component :is="Component" />
      </div>
    </Transition>
  </RouterView>
  <GlobalToastManager />
  <GlobalConfirmDialog />
  <LoadingScreen />
</template>

