<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import Sidebar from './Sidebar.vue'
import CompanyLockedState from './CompanyLockedState.vue'
import PlatformAnnouncementBanner from './PlatformAnnouncementBanner.vue'
import Topbar from './Topbar.vue'
import LegalConsentModal from './LegalConsentModal.vue'
import JobProgressToast from './JobProgressToast.vue'
import { useChatRealtime } from '@/composables/Chat/useChatRealtime'

const route = useRoute()
const authStore = useAuthStore()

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

const isSidebarOpen = ref(false)

const toggleSidebar = () => {
  isSidebarOpen.value = !isSidebarOpen.value
}
</script>

<template>
  <div :class="['flex bg-slate-50/50', isFullHeightPage ? 'h-dvh' : 'min-h-screen']">
    <Sidebar :is-open="isSidebarOpen" @close="isSidebarOpen = false" />

    <main class="flex-1 flex flex-col min-w-0 overflow-hidden relative">
      <Topbar @toggle-sidebar="toggleSidebar" />

      <PlatformAnnouncementBanner />

      <div :class="['flex-1 p-4 sm:p-6 lg:p-8', isFullHeightPage ? 'flex min-h-0 flex-col overflow-hidden' : 'overflow-auto']">
        <CompanyLockedState v-if="isCompanyLocked" />
        <RouterView v-else />
      </div>
    </main>
    <LegalConsentModal />
    <JobProgressToast />
  </div>
</template>


