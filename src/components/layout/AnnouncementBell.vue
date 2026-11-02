<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Megaphone, ArrowRight } from 'lucide-vue-next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useSchoolAnnouncementsQuery } from '@/hooks/School/Announcements/announcement.queries'

const emit = defineEmits<{ (e: 'opened'): void }>()
const open = defineModel<boolean>('open', { default: false })

const { t } = useI18n()
const router = useRouter()

const announcementFilters = ref({ page: 1 })
const { data: announcementsData, isLoading: isLoadingAnnouncements } = useSchoolAnnouncementsQuery(announcementFilters)
const announcements = computed(() => (announcementsData.value?.data?.data || []).slice(0, 3))

const toggle = () => {
  open.value = !open.value
  if (open.value) emit('opened')
}

const goToAll = () => {
  open.value = false
  router.push('/dashboard/announcements')
}
</script>

<template>
  <div class="relative">
    <Button
      :variant="open ? 'tealOutline' : 'outline'"
      size="icon"
      class="relative rounded-full md:size-10"
      :title="t('layout.topbar.announcements')"
      @click="toggle"
    >
      <Megaphone class="size-4.5" />
    </Button>

    <transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="transform opacity-0 scale-95 -translate-y-2"
      enter-to-class="transform opacity-100 scale-100 translate-y-0"
      leave-active-class="transition ease-in duration-150"
      leave-from-class="transform opacity-100 scale-100 translate-y-0"
      leave-to-class="transform opacity-0 scale-95 -translate-y-2"
    >
      <div v-if="open" class="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-full mt-2 sm:w-80 md:w-96 origin-top-right rounded-xl border border-slate-200 bg-white p-4 shadow-xl z-50">
        <div class="flex items-center justify-between pb-3 border-b border-slate-200">
          <div class="flex items-center gap-2">
            <div class="p-1.5 rounded-lg bg-slate-50 text-amber-600">
              <Megaphone :size="16" />
            </div>
            <div>
              <h4 class="font-bold text-navy-internity text-sm">{{ t('layout.topbar.announcementsTitle') }}</h4>
            </div>
          </div>
        </div>
        <div class="py-2 max-h-80 overflow-y-auto">
          <div v-if="isLoadingAnnouncements" class="py-4 text-center text-xs text-slate-500">
            {{ t('layout.topbar.announcementsLoading') }}
          </div>
          <div v-else-if="announcements.length === 0" class="py-6 text-center text-xs text-slate-500 italic">
            {{ t('layout.topbar.announcementsEmpty') }}
          </div>
          <div v-else class="space-y-1">
            <div
              v-for="ann in announcements"
              :key="ann.id"
              @click="goToAll"
              class="px-3 py-2.5 rounded-lg transition cursor-pointer border-transparent hover:bg-slate-50 border-l-2"
            >
              <div class="flex justify-between items-center mb-0.5">
                <h5 class="text-xs font-bold text-navy-internity line-clamp-1 pr-2">{{ ann.title }}</h5>
                <Badge :variant="ann.type === 'vacancy' ? 'teal' : 'navy'" class="whitespace-nowrap">
                  {{ ann.type === 'vacancy' ? t('layout.topbar.announcementTypeVacancy') : t('layout.topbar.announcementTypeAnnouncement') }}
                </Badge>
              </div>
              <p class="text-xs text-slate-500 line-clamp-2 leading-relaxed">{{ t('layout.topbar.announcementHint') }}</p>
            </div>
          </div>
        </div>
        <div class="pt-2 border-t border-slate-200">
          <Button variant="navy" class="w-full" @click="goToAll">
            {{ t('layout.topbar.announcementsAll') }}
            <ArrowRight class="size-3.5" />
          </Button>
        </div>
      </div>
    </transition>
  </div>
</template>
