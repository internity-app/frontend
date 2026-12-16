<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/lib/stores/auth'
import { useLayoutStore } from '@/lib/stores/layout'
import { useGuidedTour } from '@/composables/Tour/useGuidedTour'
import { useRequiredSetup } from '@/composables/Tour/useRequiredSetup'
import RequiredSetupGate from './RequiredSetupGate.vue'
import Sidebar from './Sidebar.vue'
import CompanyLockedState from './CompanyLockedState.vue'
import PlatformAnnouncementBanner from './PlatformAnnouncementBanner.vue'
import Topbar from './Topbar.vue'
import JobProgressToast from './JobProgressToast.vue'
import { useChatRealtime } from '@/composables/Chat/useChatRealtime'
import internityLogoTransparent from '@/assets/InternityLogoTransparant.svg'

const LegalConsentModal = defineAsyncComponent(() => import('./LegalConsentModal.vue'))

const { t } = useI18n()
const route = useRoute()
const currentYear = new Date().getFullYear()
const authStore = useAuthStore()
const layoutStore = useLayoutStore()
const { autoStart } = useGuidedTour()
const { pending, isLocked } = useRequiredSetup()

useChatRealtime()

const isCompanyLocked = computed(
  () => route.path.startsWith('/dashboard/company') && authStore.isCompanyUser && !authStore.companyId,
)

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

    <main :class="['relative flex min-w-0 flex-1 flex-col', isFullHeightPage ? 'overflow-hidden' : 'overflow-x-clip']">
      <div class="sticky top-0 z-30 bg-slate-50 px-4 pt-4 pb-2">
        <Topbar @toggle-sidebar="layoutStore.toggleSidebar()" />
      </div>

      <PlatformAnnouncementBanner v-if="!authStore.mustChangePassword" />

      <div :class="['flex-1 px-4 pt-4 pb-8', isFullHeightPage ? 'flex min-h-0 flex-col overflow-hidden' : '']">
        <CompanyLockedState v-if="isCompanyLocked" />
        <RequiredSetupGate v-else-if="isLocked && pending" :step="pending" />
        <RouterView v-else v-slot="{ Component, route: childRoute }">
          <Transition name="page">
            <div
              v-if="Component"
              :key="childRoute.path"
              :class="isFullHeightPage ? 'flex min-h-0 flex-1 flex-col' : ''"
            >
              <component :is="Component" />
            </div>
          </Transition>
        </RouterView>
      </div>

      <footer v-if="!isFullHeightPage" class="mx-4 border-t border-slate-200/80 py-4">
        <div class="flex flex-col items-center justify-between gap-2 text-xs text-slate-500 sm:flex-row">
          <div class="flex items-center gap-2">
            <img :src="internityLogoTransparent" :alt="t('layout.footer.logoAlt')" class="size-5 object-contain" />
            <span class="text-sm font-bold tracking-tight text-navy-internity">{{ t('layout.footer.brand') }}</span>
          </div>
          <p>&copy; {{ currentYear }} {{ t('layout.footer.brand') }}. {{ t('layout.footer.rights') }}</p>
        </div>
      </footer>
    </main>
    <LegalConsentModal v-if="authStore.pendingLegalDocuments.length > 0" />
    <JobProgressToast />
  </div>
</template>


