<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { Pin, PinOff, X, ChevronDown, ChevronUp, Settings, LogOut } from 'lucide-vue-next'
import { MENU_CONFIG, type MenuItem, type SubMenuItem } from '@/constants/menuConfig'
import { useAuthStore } from '@/stores/auth'
import { useLogoutMutation } from '@/hooks/Authentication/auth.mutations'

const props = defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits(['close'])
const route = useRoute()
const authStore = useAuthStore()
const { mutate: logout } = useLogoutMutation()

const isCollapsed = ref(false)
const isHovered = ref(false)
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
const isSubActive = (path: string) => route.path === path || (path !== "/dashboard" && route.path.startsWith(path + "/"))

const visibleMenuItems = computed<MenuItem[]>(() => {
  const hasRole = authStore.hasRole
  const hasPermission = authStore.hasPermission
  const hasRoleType = authStore.hasRoleType

  const computedMenus: MenuItem[] = []

  // Menu ke /dashboard/school hanya untuk School (dan Admin); /dashboard/company untuk Company, School, dan Admin.
  // Sejalan dengan guard router
  const isAllowedHref = (href?: string) =>
    (!href?.startsWith('/dashboard/school') || authStore.canAccessSchoolArea) &&
    (!href?.startsWith('/dashboard/company') || authStore.canAccessCompanyArea)

  MENU_CONFIG.forEach(group => {
    if (group.show && !group.show(hasRole, hasPermission, hasRoleType)) {
      return
    }

    if (!group.subItems && !isAllowedHref(group.href)) {
      return
    }

    if (group.subItems) {
      const visibleSubs = group.subItems.filter((sub: SubMenuItem) =>
        isAllowedHref(sub.href) && (!sub.show || sub.show(hasRole, hasPermission, hasRoleType))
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

const handleToggleMenu = (menuName: string) => {
  const isOpen = !openMenus.value[menuName]
  openMenus.value = isOpen ? { [menuName]: true } : {}
}

const isExpandedOrActive = (item: MenuItem) => {
  const isSubOpen = !!openMenus.value[item.name]
  const isAnySubActive = item.subItems?.some(sub => isSubActive(sub.href || ''))
  return isSubOpen || isAnySubActive
}

const textSpanClasses = computed(() => {
  return [
    'transition-opacity duration-200 leading-snug',
    isCollapsed.value && !isHovered.value 
      ? 'whitespace-nowrap opacity-100 md:opacity-0 md:hidden group-hover/sidebar:md:inline-block group-hover/sidebar:md:opacity-100' 
      : 'whitespace-normal opacity-100 inline-block'
  ]
})
</script>

<template>
  <div v-if="isOpen" @click="$emit('close')" class="fixed inset-0 z-40 bg-navy-internity/40 backdrop-blur-sm md:hidden"></div>

  <div :class="['hidden md:block shrink-0 transition-all duration-300 ease-in-out', isCollapsed ? 'w-20' : 'w-72']"></div>

  <aside
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
    :class="[
      'fixed inset-y-0 left-0 flex flex-col bg-slate-950 transition-all duration-300 ease-in-out h-dvh group/sidebar',
      isOpen ? 'translate-x-0 z-50' : '-translate-x-full z-50 md:translate-x-0',
      isCollapsed ? 'w-72 md:w-20 hover:md:w-72 shadow-lg hover:shadow-xl md:z-50 md:fixed md:left-0 md:top-0 md:bottom-0 md:overflow-x-hidden md:overflow-y-auto' : 'w-72 md:z-40 md:fixed md:left-0 md:top-0 md:bottom-0 md:overflow-x-hidden md:overflow-y-auto'
    ]"
  >
    <div class="absolute inset-0 z-0 pointer-events-none opacity-80 md:opacity-100 transition-opacity">
      <img src="/background-sidebar.svg" alt="Sidebar Background" class="w-full h-full object-cover object-bottom" />
    </div>

    <div :class="['relative z-10 flex flex-col items-center justify-center border-b border-white/5 px-4 transition-all duration-300 shrink-0', isCollapsed ? 'py-4 md:py-6' : 'py-6']">
      <img 
        src="/InternityLogoWhiteBG.svg" 
        alt="Logo Internity" 
        :class="['w-auto transition-all duration-300 drop-shadow-md rounded', isCollapsed && !isHovered ? 'h-10 md:h-8 group-hover/sidebar:md:h-16' : 'h-16']" 
      />
      <span :class="['text-xl font-extrabold text-white tracking-tight mt-3 transition-opacity duration-200 drop-shadow-md', isCollapsed && !isHovered ? 'opacity-100 md:opacity-0 md:hidden group-hover/sidebar:md:block group-hover/sidebar:md:opacity-100' : 'opacity-100 block']">
        Internity
      </span>

      <button 
        @click="toggleCollapse"
        :class="['hidden md:flex absolute top-4 right-4 rounded-full p-2 text-white/60 hover:text-white hover:bg-white/10 cursor-pointer transition-opacity duration-300', isCollapsed && !isHovered ? 'opacity-0 group-hover/sidebar:opacity-100' : 'opacity-100']"
        :title="isCollapsed ? 'Pin Sidebar' : 'Collapse Sidebar'"
      >
        <PinOff v-if="isCollapsed" :size="16" />
        <Pin v-else :size="16" />
      </button>

      <button 
        @click="$emit('close')"
        class="absolute top-4 right-4 rounded-full p-2 text-white/60 hover:text-white hover:bg-white/10 md:hidden"
      >
        <X :size="18" />
      </button>
    </div>

    <nav class="relative z-10 flex-1 px-4 py-6 overflow-y-auto overflow-x-hidden no-scrollbar flex flex-col gap-2">
      <template v-for="item in visibleMenuItems" :key="item.name">
        <!-- Title Items -->
        <div v-if="item.isTitle" class="pt-2 pb-1">
          <span :class="['px-2 text-xs font-bold text-white/50 uppercase tracking-wider', isCollapsed && !isHovered ? 'hidden md:hidden group-hover/sidebar:md:block' : 'block']">
            {{ item.name }}
          </span>
        </div>

        <!-- Links with SubItems -->
        <div v-else-if="item.subItems" :class="['flex flex-col relative transition-all duration-300 ease-in-out', isExpandedOrActive(item) && openMenus[item.name] ? 'mb-2' : '']">
          <button 
            @click="handleToggleMenu(item.name)"
            :class="[
              'relative z-10 w-full flex items-center justify-between gap-3 px-4 py-3.5 text-xs md:text-sm font-semibold transition-all duration-300 cursor-pointer text-start',
              isExpandedOrActive(item)
                ? 'bg-linear-to-r from-teal-internity to-teal-darker-internity text-white shadow-md rounded-xl'
                : 'text-white/70 hover:bg-white/10 hover:text-white rounded-xl'
            ]"
          >
            <div class="flex items-center gap-3">
              <component :is="item.icon" :size="20" class="shrink-0" />
              <span :class="textSpanClasses">
                {{ item.name }}
              </span>
            </div>
            
            <ChevronUp v-if="openMenus[item.name]" :size="16" :class="['text-white shrink-0 transition-opacity duration-300', isCollapsed && !isHovered ? 'opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100' : 'opacity-100']" />
            <ChevronDown v-else :size="16" :class="['text-white/60 shrink-0 transition-opacity duration-300', isCollapsed && !isHovered ? 'opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100' : 'opacity-100']" />
          </button>
          
          <div :class="[
            'relative z-0 bg-white rounded-b-2xl shadow-lg flex flex-col gap-1.5 transition-all duration-300 ease-in-out overflow-hidden mx-2',
            openMenus[item.name] 
              ? '-mt-5 pt-8 pb-5 max-h-screen opacity-100'
              : 'mt-0 pt-0 pb-0 max-h-0 opacity-0 pointer-events-none',
            isCollapsed && !isHovered
              ? 'md:max-h-0 md:opacity-0 md:overflow-hidden md:mt-0 md:pt-0 md:pb-0 ' + (openMenus[item.name] ? 'group-hover/sidebar:md:max-h-screengroup-hover/sidebar:md:opacity-100 group-hover/sidebar:md:-mt-5 group-hover/sidebar:md:pt-8 group-hover/sidebar:md:pb-5' : '')
              : ''
          ]">
            <RouterLink 
              v-for="sub in item.subItems"
              :key="sub.name"
              :to="sub.href || '#'"
              @click="$emit('close')"
              :class="[
                'flex items-center px-4 py-2 mx-2 rounded-xl text-xs md:text-sm transition-colors duration-200',
                isSubActive(sub.href || '') 
                  ? 'text-navy-internity font-extrabold' 
                  : 'text-slate-500 hover:text-navy-internity font-bold'
              ]"
            >
              <span :class="textSpanClasses">
                {{ sub.name }}
              </span>
            </RouterLink>
          </div>
        </div>

        <!-- Single Links -->
        <RouterLink 
          v-else
          :to="item.href || '#'" 
          @click="$emit('close')"
          :class="[
            'relative flex items-center gap-3 px-4 py-3.5 text-xs md:text-sm font-semibold transition-all duration-300 rounded-2xl',
            isActive(item.href || '') 
              ? 'bg-linear-to-r from-teal-internity to-teal-darker-internity text-white shadow-lg' 
              : 'text-white/70 hover:bg-white/10 hover:text-white'
          ]"
        >
          <component :is="item.icon" :size="20" class="shrink-0" />
          <span :class="textSpanClasses">
            {{ item.name }}
          </span>
        </RouterLink>
      </template>
    </nav>

    <div class="relative z-10 mx-3 mb-8 md:mb-6 mt-2 p-2 pb-4 flex flex-col gap-1 rounded-3xl bg-white/5 backdrop-blur-md border border-white/10 shadow-2xl shrink-0 transition-all duration-300">
      <RouterLink
        to="/dashboard/system/settings"
        @click="$emit('close')"
        :class="[
          'flex items-center gap-3.5 px-3 py-2.5 text-sm font-semibold transition rounded-xl',
          route.path === '/dashboard/system/settings'
            ? 'bg-white/20 text-white'
            : 'text-white hover:bg-white/10'
        ]"
      >
        <Settings :size="20" class="shrink-0" />
        <span :class="textSpanClasses">
          Pengaturan
        </span>
      </RouterLink>
      <button
        @click="handleSidebarLogout"
        class="flex w-full items-center gap-3.5 px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-white/10 rounded-xl transition text-left cursor-pointer"
      >
        <LogOut :size="20" class="shrink-0" />
        <span :class="textSpanClasses">
          Keluar
        </span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
