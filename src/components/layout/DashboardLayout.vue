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

const route = useRoute()
const authStore = useAuthStore()

// Sebagian endpoint backend mengembalikan semua data bila akun perusahaan tidak punya company_id,
// jadi halaman perusahaan dikunci di sisi tampilan (backend tetap perlu menolaknya).
const isCompanyLocked = computed(
  () => route.path.startsWith('/dashboard/company') && authStore.isCompanyUser && !authStore.companyId,
)

const isSidebarOpen = ref(false)

const toggleSidebar = () => {
  isSidebarOpen.value = !isSidebarOpen.value
}
</script>

<template>
  <div class="flex min-h-screen bg-slate-50/50">
    <!-- Sidebar Component -->
    <Sidebar :is-open="isSidebarOpen" @close="isSidebarOpen = false" />

    <!-- Main Content -->
    <main class="flex-1 flex flex-col min-w-0 overflow-hidden relative">
      <!-- Topbar Component -->
      <Topbar @toggle-sidebar="toggleSidebar" />

      <!-- Pengumuman platform (pemeliharaan, gangguan, info) -->
      <PlatformAnnouncementBanner />

      <!-- Page Content -->
      <div class="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
        <CompanyLockedState v-if="isCompanyLocked" />
        <RouterView v-else />
      </div>
    </main>
    <LegalConsentModal />
    <JobProgressToast />
  </div>
</template>


