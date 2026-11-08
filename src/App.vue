<script setup lang="ts">
import { RouterView, useRoute, useRouter } from 'vue-router'
import { watch, onMounted } from 'vue'
import GlobalToastManager from '@/components/ui/Toast/GlobalToastManager.vue'
import GlobalConfirmDialog from '@/components/ui/dialog/GlobalConfirmDialog.vue'
import LoadingScreen from '@/components/ui/LoadingScreen.vue'
import { useAuthStore } from '@/stores/auth'
import { isAppLocale, setAppLocale } from '@/lib/locale'
import { useRegisterDeviceTokenMutation } from '@/hooks/Notifications/notification.mutations'
import { messaging, getToken, onMessage, rememberFcmToken, FCM_VAPID_KEY } from '@/lib/realtime'
import { useQueryClient } from '@tanstack/vue-query'
import { toast } from '@/lib/toast'
import { stripNotificationLinks } from '@/lib/notification'
import { CHAT_QUERY_KEYS } from '@/hooks/Chat/chat.keys'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const { mutate: registerToken } = useRegisterDeviceTokenMutation()
const queryClient = useQueryClient()

const initializeFCM = async () => {
  if (!authStore.isAuthenticated || !messaging || authStore.mustChangePassword) return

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

  if (messaging) {
    onMessage(messaging, (payload) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] })

      // Ruang baru belum dilanggani channel realtime-nya, jadi push chat dipakai untuk memuat ulang daftar ruang.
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
  <RouterView />
  <GlobalToastManager />
  <GlobalConfirmDialog />
  <LoadingScreen />
</template>

