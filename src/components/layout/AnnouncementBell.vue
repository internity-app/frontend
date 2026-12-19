<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Megaphone, ArrowRight } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useSchoolAnnouncementsQuery } from '@/hooks/School/Announcements/announcement.queries'
import TopbarPanel from './TopbarPanel.vue'

const open = defineModel<boolean>('open', { default: false })

const { t } = useI18n()
const router = useRouter()

const announcementFilters = ref({ page: 1 })
const { data: announcementsData, isLoading: isLoadingAnnouncements } = useSchoolAnnouncementsQuery(announcementFilters, open)
const announcements = computed(() => (announcementsData.value?.data?.data || []).slice(0, 3))

const goToAll = () => {
  open.value = false
  router.push('/dashboard/announcements')
}
</script>

<template>
  <div class="relative">
    <Button
      :variant="open ? 'tealOutline' : 'ghost'"
      size="icon"
      class="relative rounded-full md:size-10"
      :title="t('layout.topbar.announcements')"
      :aria-expanded="open"
      @click="open = !open"
    >
      <Megaphone class="size-4.5" />
    </Button>

    <TopbarPanel :open="open" :icon="Megaphone" tone="amber" :title="t('layout.topbar.announcementsTitle')">
      <div v-if="isLoadingAnnouncements" class="py-6 text-center text-xs text-slate-500">
        {{ t('layout.topbar.announcementsLoading') }}
      </div>
      <div v-else-if="announcements.length === 0" class="py-8 text-center text-xs text-slate-500">
        {{ t('layout.topbar.announcementsEmpty') }}
      </div>
      <ul v-else class="divide-y divide-slate-100">
        <li v-for="ann in announcements" :key="ann.id">
          <button type="button" class="flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-slate-50" @click="goToAll">
            <span class="flex items-center justify-between gap-2">
              <span class="line-clamp-1 text-xs font-bold text-navy-internity">{{ ann.title }}</span>
              <Badge :variant="ann.type === 'vacancy' ? 'warning' : 'teal'" class="whitespace-nowrap">
                {{ ann.type === 'vacancy' ? t('layout.topbar.announcementTypeVacancy') : t('layout.topbar.announcementTypeAnnouncement') }}
              </Badge>
            </span>
            <span class="line-clamp-2 text-xs leading-relaxed text-slate-500">{{ t('layout.topbar.announcementHint') }}</span>
          </button>
        </li>
      </ul>

      <template #footer>
        <Button variant="tealOutline" class="w-full" @click="goToAll">
          {{ t('layout.topbar.announcementsAll') }}
          <ArrowRight class="size-3.5" />
        </Button>
      </template>
    </TopbarPanel>
  </div>
</template>
