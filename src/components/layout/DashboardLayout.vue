<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useLayoutStore } from '@/stores/layout'
import { useGuidedTour } from '@/composables/Tour/useGuidedTour'
import { useRequiredSetup } from '@/composables/Tour/useRequiredSetup'
import RequiredSetupGate from './RequiredSetupGate.vue'
import Sidebar from './Sidebar.vue'
import CompanyLockedState from './CompanyLockedState.vue'
import PlatformAnnouncementBanner from './PlatformAnnouncementBanner.vue'
import Topbar from './Topbar.vue'
import LegalConsentModal from './LegalConsentModal.vue'
import JobProgressToast from './JobProgressToast.vue'
import { useChatRealtime } from '@/composables/Chat/useChatRealtime'

const route = useRoute()
const authStore = useAuthStore()
const layoutStore = useLayoutStore()
const { autoStart } = useGuidedTour()
const { pending, isLocked } = useRequiredSetup()

useChatRealtime()

/**
 * Sebagian endpoint backend mengembalikan semua data bila akun perusahaan tidak punya company_id,
 * jadi halaman perusahaan dikunci di sisi tampilan (backend tetap perlu menolaknya).
 */
const isCompanyLocked = computed(
  () => route.path.startsWith('/dashboard/company') && authStore.isCompanyUser && !authStore.companyId,
)

/** Halaman chat mengisi tinggi layar penuh agar jarak atas dan bawah panel sama. */
const isFullHeightPage = computed(() => route.name === 'general.chats')

let autoStartTimer: number | undefined
watch(
  () => [route.name, authStore.user?.id, authStore.pendingLegalDocuments.length, isCompanyLocked.value, pending.value?.id],
  () => {
    window.clearTimeout(autoStartTimer)
    if (!pending.value) autoStartTimer = window.setTimeout(autoStart, 800)
  },
  { immediate: true },
)
onBeforeUnmount(() => window.clearTimeout(autoStartTimer))
</script>

<template>
  <div :class="['flex bg-slate-50', isFullHeightPage ? 'h-dvh' : 'min-h-screen']">
    <Sidebar :is-open="layoutStore.isSidebarOpen" @close="layoutStore.closeSidebar()" />

    <main class="flex-1 flex flex-col min-w-0 overflow-hidden relative">
      <div class="relative z-30 px-4 pt-4">
        <Topbar @toggle-sidebar="layoutStore.toggleSidebar()" />
      </div>

      <PlatformAnnouncementBanner v-if="!authStore.mustChangePassword" />

      <div :class="['flex-1 px-4 pt-6 pb-8', isFullHeightPage ? 'flex min-h-0 flex-col overflow-hidden' : 'overflow-auto']">
        <CompanyLockedState v-if="isCompanyLocked" />
        <RequiredSetupGate v-else-if="isLocked && pending" :step="pending" />
        <RouterView v-else />
      </div>
    </main>
    <LegalConsentModal />
    <JobProgressToast />
  </div>
</template>


