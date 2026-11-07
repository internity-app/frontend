<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { PanelLeftClose, PanelLeftOpen, X, ChevronDown, ChevronUp, Settings, LogOut } from '@lucide/vue'
import { MENU_CONFIG, type MenuItem, type SubMenuItem } from '@/constants/menuConfig'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth'
import { useLayoutStore } from '@/stores/layout'
import { useLogoutMutation } from '@/hooks/Authentication/auth.mutations'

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

  <div :class="['hidden md:block shrink-0 transition-all duration-300 ease-in-out', isCollapsed ? 'w-20' : 'w-68']"></div>

  <aside
    data-tour="sidebar"
    :class="[
      'fixed inset-y-0 left-0 flex flex-col bg-slate-950 transition-all duration-300 ease-in-out h-dvh',
      isOpen ? 'translate-x-0 z-50' : '-translate-x-full z-50 md:translate-x-0',
      isCollapsed ? 'w-68 md:w-20' : 'w-68',
      'md:z-40 md:fixed md:left-0 md:top-0 md:bottom-0 md:overflow-x-hidden md:overflow-y-auto'
    ]"
  >
    <div class="absolute inset-0 z-0 pointer-events-none opacity-80 md:opacity-100 transition-opacity">
      <img src="/background-sidebar.svg" :alt="t('menu.sidebar.backgroundAlt')" class="w-full h-full object-cover object-bottom" />
    </div>

    <div :class="['relative z-10 flex flex-col items-center justify-center border-b border-white/5 px-4 transition-all duration-300 shrink-0 py-4']">
      <img
        src="/InternityLogoWhiteBG.svg"
        :alt="t('menu.sidebar.logoAlt')"
        :class="['w-auto transition-all duration-300 drop-shadow-md rounded', isCollapsed ? 'h-10 md:h-8' : 'h-12']"
      />
      <span :class="['text-lg font-extrabold text-white tracking-tight mt-2 transition-opacity duration-200 drop-shadow-md', isCollapsed ? 'opacity-100 md:hidden' : 'opacity-100 block']">
        Internity
      </span>

      <Button
        variant="ghostInverse"
        size="icon-sm"
        :class="['hidden md:flex rounded-full', isCollapsed ? 'mt-3' : 'absolute top-4 right-4']"
        :title="isCollapsed ? t('menu.sidebar.expand') : t('menu.sidebar.collapse')"
        @click="toggleCollapse"
      >
        <PanelLeftOpen v-if="isCollapsed" />
        <PanelLeftClose v-else />
      </Button>

      <Button
        variant="ghostInverse"
        size="icon-sm"
        class="absolute top-4 right-4 rounded-full md:hidden"
        @click="$emit('close')"
      >
        <X class="size-4.5" />
      </Button>
    </div>

    <nav class="relative z-10 flex-1 px-3 py-4 overflow-y-auto overflow-x-hidden flex flex-col gap-2">
      <template v-for="item in visibleMenuItems" :key="item.name">
        <div v-if="item.isTitle" class="pt-2 pb-1">
          <span :class="['px-2 text-xs font-bold text-white/50 uppercase tracking-wider', isCollapsed ? 'block md:hidden' : 'block']">
            {{ t(item.name) }}
          </span>
        </div>

        <div v-else-if="item.subItems" :class="['flex flex-col relative', layoutStore.isTourRunning ? '' : 'transition-all duration-300 ease-in-out', isExpandedOrActive(item) && openMenus[item.name] ? 'mb-2' : '']">
          <button
            @click="handleGroupClick(item.name)"
            :data-tour="`menu-${item.name}`"
            :title="isCollapsed ? t(item.name) : undefined"
            :class="[
              'relative z-10 w-full flex items-center justify-between gap-3 px-4 py-3.5 text-xs md:text-sm font-semibold transition-all duration-300 cursor-pointer text-start',
              isCollapsed ? 'md:justify-center' : '',
              isExpandedOrActive(item)
                ? 'bg-linear-to-r from-teal-internity to-teal-darker-internity text-white shadow-md rounded-xl'
                : 'text-white/70 hover:bg-white/10 hover:text-white rounded-xl'
            ]"
          >
            <div class="flex items-center gap-3">
              <component :is="item.icon" :size="20" class="shrink-0" />
              <span :class="textSpanClasses">
                {{ t(item.name) }}
              </span>
            </div>

            <ChevronUp v-if="openMenus[item.name]" :size="16" :class="['text-white shrink-0', isCollapsed ? 'md:hidden' : '']" />
            <ChevronDown v-else :size="16" :class="['text-white/60 shrink-0', isCollapsed ? 'md:hidden' : '']" />
          </button>

          <div :class="[
            'relative z-0 bg-white rounded-b-2xl shadow-lg flex flex-col gap-1.5 overflow-hidden mx-2',
            layoutStore.isTourRunning ? '' : 'transition-all duration-300 ease-in-out',
            openMenus[item.name]
              ? '-mt-5 pt-8 pb-5 max-h-screen opacity-100'
              : 'mt-0 pt-0 pb-0 max-h-0 opacity-0 pointer-events-none',
            isCollapsed ? 'md:hidden' : ''
          ]">
            <RouterLink
              v-for="sub in item.subItems"
              :key="sub.name"
              :to="sub.href || '#'"
              :data-tour="`menu-${sub.name}`"
              @click="$emit('close')"
              :class="[
                'flex items-center px-4 py-2 mx-2 rounded-xl text-xs md:text-sm transition-colors duration-200',
                isSubActive(sub.href || '')
                  ? 'text-navy-internity font-extrabold'
                  : 'text-slate-500 hover:text-navy-internity font-bold'
              ]"
            >
              <span class="transition-opacity duration-200 leading-snug whitespace-normal opacity-100 inline-block">
                {{ t(sub.name) }}
              </span>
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
            'relative flex items-center gap-3 px-4 py-3.5 text-xs md:text-sm font-semibold transition-all duration-300 rounded-2xl',
            isCollapsed ? 'md:justify-center' : '',
            isActive(item.href || '')
              ? 'bg-linear-to-r from-teal-internity to-teal-darker-internity text-white shadow-lg'
              : 'text-white/70 hover:bg-white/10 hover:text-white'
          ]"
        >
          <component :is="item.icon" :size="20" class="shrink-0" />
          <span :class="textSpanClasses">
            {{ t(item.name) }}
          </span>
        </RouterLink>
      </template>
    </nav>

    <div class="relative z-10 mx-3 mb-8 md:mb-6 mt-2 p-2 pb-4 flex flex-col gap-1 rounded-3xl bg-white/5 backdrop-blur-md border border-white/10 shadow-2xl shrink-0 transition-all duration-300">
      <RouterLink
        v-if="authStore.hasPermission('auth:read') || authStore.user?.must_change_password"
        to="/dashboard/system/settings"
        :title="isCollapsed ? t('menu.settings') : undefined"
        @click="$emit('close')"
        :class="[
          'flex items-center gap-3.5 px-3 py-2.5 text-sm font-semibold transition rounded-xl',
          isCollapsed ? 'md:justify-center' : '',
          route.path === '/dashboard/system/settings'
            ? 'bg-white/20 text-white'
            : 'text-white hover:bg-white/10'
        ]"
      >
        <Settings :size="20" class="shrink-0" />
        <span :class="textSpanClasses">
          {{ t('menu.settings') }}
        </span>
      </RouterLink>
      <Button
        type="button"
        variant="destructive"
        :title="isCollapsed ? t('menu.logout') : undefined"
        :class="['mt-1 h-auto w-full justify-start gap-3.5 rounded-xl px-3 py-2.5 font-semibold shadow-sm', isCollapsed ? 'md:justify-center' : '']"
        @click="handleSidebarLogout"
      >
        <LogOut :size="20" class="shrink-0" />
        <span :class="textSpanClasses">
          {{ t('menu.logout') }}
        </span>
      </Button>
    </div>
  </aside>
</template>
