<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { PanelLeftClose, PanelLeftOpen, X, ChevronDown, ChevronRight, LogOut, School, Building2, User as UserIcon } from '@lucide/vue'
import { MENU_CONFIG, type MenuItem, type SubMenuItem } from '@/constants/menuConfig'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth'
import { useLayoutStore } from '@/stores/layout'
import { useLogoutMutation } from '@/hooks/Authentication/auth.mutations'
import { useSchoolProfileQuery } from '@/hooks/School/Profile/schoolProfile.queries'
import { resolveStorageUrl } from '@/lib/file'

const props = defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits(['close'])
const route = useRoute()
const { t } = useI18n()
const authStore = useAuthStore()
const { mutate: logout } = useLogoutMutation()

const isCollapsed = ref(false)
const openMenus = ref<Record<string, boolean>>({})

onMounted(() => {
  const saved = localStorage.getItem("sidebar_collapsed");
  if (saved === "true") {
    isCollapsed.value = true;
  }
})

const toggleCollapse = () => {
  isCollapsed.value = !isCollapsed.value
  localStorage.setItem("sidebar_collapsed", String(isCollapsed.value))
}

const handleSidebarLogout = () => {
  emit('close')
  logout()
}

const isSchoolUser = computed(() => authStore.user?.role_type === 'school' && authStore.hasPermission('school-profile:read'))
const { data: schoolProfile } = useSchoolProfileQuery(isSchoolUser)

const organization = computed(() => {
  if (isSchoolUser.value && schoolProfile.value?.data) {
    return { icon: School, name: schoolProfile.value.data.name, detail: t('menu.sidebar.npsn', { npsn: schoolProfile.value.data.npsn }) }
  }
  const companyName = authStore.user?.profile?.company_name
  if (authStore.isCompanyUser && companyName) {
    return { icon: Building2, name: companyName, detail: t('menu.sidebar.companyLabel') }
  }
  return null
})

const roleName = computed(() => {
  const role = authStore.user?.roles?.[0]
  if (!role) return t('layout.topbar.defaultUser')
  return typeof role === 'string' ? role : role.name
})

const SETTINGS_PATH = '/dashboard/system/settings'
const canOpenSettings = computed(() => authStore.hasPermission('auth:read') || !!authStore.user?.must_change_password)

const avatarUrl = computed(() => resolveStorageUrl(authStore.user?.avatar))
const failedAvatarUrl = ref<string | null>(null)

const isActive = (path: string) => route.path === path || (path !== "/dashboard" && route.path.startsWith(path + "/"))

const activeSubHref = computed(() => {
  const hrefs = visibleMenuItems.value
    .flatMap((item) => item.subItems ?? [])
    .map((sub) => sub.href ?? '')
    .filter((href) => href !== '' && (route.path === href || route.path.startsWith(href + "/")));
  return hrefs.sort((a, b) => b.length - a.length)[0] ?? '';
});
const isSubActive = (path: string) => path !== '' && path === activeSubHref.value

const visibleMenuItems = computed<MenuItem[]>(() => {
  const hasRole = authStore.hasRole
  const hasPermission = authStore.hasPermission
  const hasRoleType = authStore.hasRoleType

  const computedMenus: MenuItem[] = []

  MENU_CONFIG.forEach(group => {
    if (group.show && !group.show(hasRole, hasPermission, hasRoleType)) {
      return
    }

    if (group.subItems) {
      const visibleSubs = group.subItems.filter((sub: SubMenuItem) =>
        !sub.show || sub.show(hasRole, hasPermission, hasRoleType)
      )

      if (visibleSubs.length > 1) {
        computedMenus.push({
          name: group.name,
          icon: group.icon,
          subItems: visibleSubs
        })
      } else if (visibleSubs.length === 1) {
        computedMenus.push({
          name: visibleSubs[0].name,
          href: visibleSubs[0].href,
          icon: group.icon
        })
      }
    } else {
      if (!group.show || group.show(hasRole, hasPermission, hasRoleType)) {
        computedMenus.push(group as MenuItem)
      }
    }
  })

  return computedMenus
})

watch(() => route.path, () => {
  const activeGroup = visibleMenuItems.value.find(item => item.subItems?.some(sub => isSubActive(sub.href || '')))
  if (activeGroup) {
    openMenus.value[activeGroup.name] = true
  }
}, { immediate: true })

const layoutStore = useLayoutStore()

watch(() => layoutStore.requestedGroup, (name) => {
  if (!name) return
  if (isCollapsed.value) {
    isCollapsed.value = false
    localStorage.setItem("sidebar_collapsed", "false")
  }
  openMenus.value = { [name]: true }
  layoutStore.requestedGroup = null
})

const handleToggleMenu = (menuName: string) => {
  const isOpen = !openMenus.value[menuName]
  openMenus.value = isOpen ? { [menuName]: true } : {}
}

/**
 * Sidebar ciut hanya menampilkan ikon, jadi submenunya tersembunyi. Klik grup di desktop
 * membuka sidebar dan grup itu sekaligus. Di layar kecil sidebar berupa drawer penuh, tidak ikut ciut.
 */
const handleGroupClick = (menuName: string) => {
  if (isCollapsed.value && window.matchMedia('(min-width: 768px)').matches) {
    toggleCollapse()
    openMenus.value = { [menuName]: true }
    return
  }
  handleToggleMenu(menuName)
}

const isExpandedOrActive = (item: MenuItem) => {
  const isSubOpen = !!openMenus.value[item.name]
  const isAnySubActive = item.subItems?.some(sub => isSubActive(sub.href || ''))
  return isSubOpen || isAnySubActive
}

const textSpanClasses = computed(() => {
  return [
    'transition-opacity duration-200 leading-snug',
    isCollapsed.value
      ? 'whitespace-nowrap opacity-100 md:hidden'
      : 'whitespace-normal opacity-100 inline-block'
  ]
})
</script>

<template>
  <div v-if="isOpen" @click="$emit('close')" class="fixed inset-0 z-40 bg-navy-internity/40 backdrop-blur-sm md:hidden"></div>

  <div :class="['hidden md:block shrink-0 transition-all duration-300 ease-in-out', isCollapsed ? 'w-24' : 'w-68']"></div>

  <aside
    data-tour="sidebar"
    :class="[
      'fixed inset-y-0 left-0 flex flex-col overflow-hidden bg-navy-internity transition-all duration-300 ease-in-out h-dvh',
      isOpen ? 'translate-x-0 z-50' : '-translate-x-full z-50 md:translate-x-0',
      isCollapsed ? 'w-72 md:w-20' : 'w-72 md:w-64',
      'md:z-40 md:inset-y-4 md:left-4 md:h-auto md:rounded-3xl md:shadow-2xl'
    ]"
  >
    <div class="absolute inset-0 z-0 pointer-events-none">
      <img src="/background-sidebar.svg" :alt="t('menu.sidebar.backgroundAlt')" class="w-full h-full object-cover object-bottom" />
    </div>

    <div :class="['relative z-10 flex shrink-0 items-center gap-3 px-5 pt-5 pb-3', isCollapsed ? 'md:flex-col md:px-3' : '']">
      <img src="/InternityLogoWhiteBG.svg" :alt="t('menu.sidebar.logoAlt')" class="size-8 shrink-0 rounded-md" />
      <span :class="['flex-1 text-lg font-bold tracking-tight text-white', isCollapsed ? 'md:hidden' : '']">Internity</span>

      <Button
        variant="ghostInverse"
        size="icon-sm"
        class="hidden md:flex"
        :title="isCollapsed ? t('menu.sidebar.expand') : t('menu.sidebar.collapse')"
        @click="toggleCollapse"
      >
        <PanelLeftOpen v-if="isCollapsed" />
        <PanelLeftClose v-else />
      </Button>

      <Button variant="ghostInverse" size="icon-sm" class="md:hidden" @click="$emit('close')">
        <X class="size-4.5" />
      </Button>
    </div>

    <div
      v-if="organization"
      :title="isCollapsed ? organization.name : undefined"
      :class="['relative z-10 mx-3 mb-2 flex shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3', isCollapsed ? 'md:justify-center md:p-2' : '']"
    >
      <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-internity text-white">
        <component :is="organization.icon" class="size-4.5" />
      </span>
      <span :class="['min-w-0 flex-1', isCollapsed ? 'md:hidden' : '']">
        <span class="block truncate text-sm font-semibold text-white">{{ organization.name }}</span>
        <span class="block truncate text-xs text-white/60">{{ organization.detail }}</span>
      </span>
    </div>

    <nav class="relative z-10 flex-1 px-3 py-2 overflow-y-auto overflow-x-hidden flex flex-col gap-2">
      <template v-for="item in visibleMenuItems" :key="item.name">
        <div v-if="item.isTitle" class="pt-2 pb-1">
          <span :class="['px-2 text-xs font-bold text-white/50 uppercase tracking-wider', isCollapsed ? 'block md:hidden' : 'block']">
            {{ t(item.name) }}
          </span>
        </div>

        <div v-else-if="item.subItems" :class="['flex flex-col relative', layoutStore.isTourRunning ? '' : 'transition-all duration-300 ease-in-out']">
          <button
            @click="handleGroupClick(item.name)"
            :data-tour="`menu-${item.name}`"
            :title="isCollapsed ? t(item.name) : undefined"
            :class="[
              'relative z-10 w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-xs md:text-sm font-semibold transition-all duration-300 cursor-pointer text-start',
              isCollapsed ? 'md:justify-center' : '',
              isExpandedOrActive(item)
                ? 'bg-linear-to-r from-teal-internity to-teal-deep-internity text-white shadow-md'
                : 'text-white/75 hover:bg-white/10 hover:text-white'
            ]"
          >
            <div class="flex items-center gap-3">
              <component :is="item.icon" :size="18" class="shrink-0" />
              <span :class="textSpanClasses">
                {{ t(item.name) }}
              </span>
            </div>

            <ChevronDown v-if="openMenus[item.name]" :size="16" :class="['text-white shrink-0', isCollapsed ? 'md:hidden' : '']" />
            <ChevronRight v-else :size="16" :class="['text-white/50 shrink-0', isCollapsed ? 'md:hidden' : '']" />
          </button>

          <div :class="[
            'relative ml-5 flex flex-col gap-1.5 overflow-hidden border-l border-white/15 pl-3',
            layoutStore.isTourRunning ? '' : 'transition-all duration-300 ease-in-out',
            openMenus[item.name]
              ? 'mt-2 max-h-screen opacity-100'
              : 'mt-0 max-h-0 opacity-0 pointer-events-none',
            isCollapsed ? 'md:hidden' : ''
          ]">
            <RouterLink
              v-for="sub in item.subItems"
              :key="sub.name"
              :to="sub.href || '#'"
              :data-tour="`menu-${sub.name}`"
              @click="$emit('close')"
              :class="[
                'flex items-center rounded-lg px-3 py-2 text-xs md:text-sm leading-snug transition-colors duration-200',
                isSubActive(sub.href || '')
                  ? 'bg-white/10 font-semibold text-white'
                  : 'text-white/65 hover:bg-white/5 hover:text-white'
              ]"
            >
              {{ t(sub.name) }}
            </RouterLink>
          </div>
        </div>

        <RouterLink
          v-else
          :to="item.href || '#'"
          :data-tour="`menu-${item.name}`"
          :title="isCollapsed ? t(item.name) : undefined"
          @click="$emit('close')"
          :class="[
            'relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs md:text-sm font-semibold transition-all duration-300',
            isCollapsed ? 'md:justify-center' : '',
            isActive(item.href || '')
              ? 'bg-linear-to-r from-teal-internity to-teal-deep-internity text-white shadow-md'
              : 'text-white/75 hover:bg-white/10 hover:text-white'
          ]"
        >
          <component :is="item.icon" :size="18" class="shrink-0" />
          <span :class="textSpanClasses">
            {{ t(item.name) }}
          </span>
        </RouterLink>
      </template>
    </nav>

    <div :class="['relative z-10 mx-3 mt-3 mb-6 flex shrink-0 items-center gap-2 border-t border-white/10 pt-4', isCollapsed ? 'md:flex-col' : '']">
      <component
        :is="canOpenSettings ? RouterLink : 'div'"
        v-bind="canOpenSettings ? { to: SETTINGS_PATH } : {}"
        :title="canOpenSettings ? t('menu.settings') : undefined"
        :class="['flex min-w-0 flex-1 items-center gap-3 rounded-md p-1.5', canOpenSettings ? 'transition-colors hover:bg-white/10' : '', isCollapsed ? 'md:flex-none' : '']"
        @click="canOpenSettings && $emit('close')"
      >
        <span class="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-internity text-white ring-2 ring-white/20">
          <img
            v-if="avatarUrl && avatarUrl !== failedAvatarUrl"
            :src="avatarUrl"
            :alt="t('settings.profilePhotoAlt')"
            class="size-full object-cover"
            @error="failedAvatarUrl = avatarUrl"
          />
          <UserIcon v-else class="size-4.5" />
        </span>
        <span :class="['min-w-0 flex-1', isCollapsed ? 'md:hidden' : '']">
          <span class="block truncate text-sm font-semibold text-white">{{ authStore.user?.full_name || t('layout.topbar.defaultUser') }}</span>
          <span class="block truncate text-xs text-white/60">{{ roleName }}</span>
        </span>
      </component>
      <Button
        type="button"
        variant="ghostInverse"
        size="icon-sm"
        class="hover:bg-destructive hover:text-white"
        :title="t('menu.logout')"
        :aria-label="t('menu.logout')"
        @click="handleSidebarLogout"
      >
        <LogOut />
      </Button>
    </div>
  </aside>
</template>
