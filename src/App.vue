<script setup lang="ts">
import { RouterView, useRoute, useRouter } from 'vue-router'
import { watch, onMounted } from 'vue'
import GlobalToastManager from '@/components/ui/Toast/GlobalToastManager.vue'
import GlobalConfirmDialog from '@/components/ui/dialog/GlobalConfirmDialog.vue'
import LoadingScreen from '@/components/ui/LoadingScreen.vue'
import { useAuthStore } from '@/stores/auth'
import { useRegisterDeviceTokenMutation } from '@/hooks/Notifications/notification.mutations'
import { messaging, getToken, onMessage } from '@/lib/firebase'
import { useQueryClient } from '@tanstack/vue-query'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const { mutate: registerToken } = useRegisterDeviceTokenMutation()
const queryClient = useQueryClient()

const initializeFCM = async () => {
  if (!authStore.isAuthenticated || !messaging) return

  if (Notification.permission === 'denied') {
    console.warn('Notifikasi diblokir oleh peramban. Silakan klik ikon gembok di URL bar untuk mengizinkan notifikasi.');
    return;
  }

  try {
    const permission = await Notification.requestPermission()
    if (permission === 'granted') {
      const token = await getToken(messaging)
      
      if (token) {
        registerToken({ fcm_token: token, device_type: 'Web' })
      }
    }
  } catch (error) {
    console.error('FCM initialization error:', error)
  }
}

onMounted(() => {
  initializeFCM()

  if (messaging) {
    onMessage(messaging, () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    })
  }
})

watch(() => authStore.isAuthenticated, (isAuth) => {
  if (isAuth) {
    initializeFCM()
    return
  }

  // Sesi berakhir di tab lain (logout / refresh gagal): keluarkan juga dari halaman yang butuh login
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

