<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';
import { useIntervalFn, usePreferredReducedMotion } from '@vueuse/core';
import { ChevronRight, Megaphone } from '@lucide/vue';
import { Badge } from '@/components/ui/badge';
import { intlLocale } from '@/lib/locale';
import { useAuthStore } from '@/lib/stores/auth';
import type { DashboardAnnouncement } from '@/types/Dashboard/Overview/common';
import DashboardCardHeader from './DashboardCardHeader.vue';

const AUTOPLAY_INTERVAL_MS = 5000;

const props = defineProps<{
  announcements?: DashboardAnnouncement[];
}>();

const { t } = useI18n();
const canOpen = useAuthStore().hasPermission('announcements:read');
const reducedMotion = usePreferredReducedMotion();

const items = computed(() => props.announcements ?? []);

const track = ref<HTMLElement | null>(null);
const current = ref(0);
const paused = ref(false);

const slideStep = (el: HTMLElement) => {
  const [first, second] = Array.from(el.children) as HTMLElement[];
  return second && first ? second.offsetLeft - first.offsetLeft : el.clientWidth;
};

const goTo = (index: number) => {
  const el = track.value;
  if (!el) return;
  el.scrollTo({ left: index * slideStep(el), behavior: reducedMotion.value === 'reduce' ? 'auto' : 'smooth' });
};

const onScroll = () => {
  const el = track.value;
  if (el) current.value = Math.round(el.scrollLeft / slideStep(el));
};

useIntervalFn(() => {
  if (paused.value || reducedMotion.value === 'reduce' || items.value.length < 2) return;
  goTo((current.value + 1) % items.value.length);
}, AUTOPLAY_INTERVAL_MS);

watch(() => items.value.length, (length) => {
  if (current.value >= length) goTo(0);
});

const typeLabel = (item: DashboardAnnouncement) =>
  t(`schoolFeedback.announcements.type.${item.type === 'vacancy' ? 'vacancy' : 'announcement'}`);

const shownDate = (item: DashboardAnnouncement) => new Date(item.published_at ?? item.created_at);
const monthOf = (item: DashboardAnnouncement) => shownDate(item).toLocaleDateString(intlLocale(), { month: 'short' });

const slideBindings = (item: DashboardAnnouncement) =>
  canOpen ? { to: { name: 'announcements.public', query: { id: item.id } } } : {};
</script>

<template>
  <section
    v-if="items.length"
    class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    :aria-label="t('dashboard.announcements.title')"
    @mouseenter="paused = true"
    @mouseleave="paused = false"
    @focusin="paused = true"
    @focusout="paused = false"
  >
    <DashboardCardHeader :icon="Megaphone" :title="t('dashboard.announcements.title')">
      <RouterLink
        v-if="canOpen"
        :to="{ name: 'announcements.public' }"
        class="inline-flex shrink-0 items-center gap-1 self-start rounded-md text-sm font-semibold text-teal-internity transition-colors hover:text-teal-hover-internity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-internity md:self-center"
      >
        {{ t('dashboard.announcements.seeAll') }}
        <ChevronRight class="size-4" />
      </RouterLink>
    </DashboardCardHeader>

    <div ref="track" class="mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto" @scroll.passive="onScroll">
      <component
        :is="canOpen ? RouterLink : 'div'"
        v-for="(item, index) in items"
        :key="item.id"
        v-bind="slideBindings(item)"
        :aria-label="t('dashboard.announcements.slideLabel', { current: index + 1, total: items.length, title: item.title })"
        class="group flex w-full shrink-0 snap-start items-center gap-4 rounded-xl bg-slate-50 p-4 outline-none transition-colors hover:bg-teal-internity/5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-internity"
      >
        <div
          class="flex shrink-0 flex-col items-center justify-center rounded-xl bg-teal-internity/10 px-3 py-2 text-teal-dark-internity"
          aria-hidden="true"
        >
          <span class="text-lg font-bold leading-none">{{ shownDate(item).getDate() }}</span>
          <span class="mt-1 text-xs font-semibold uppercase leading-none">{{ monthOf(item) }}</span>
        </div>

        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex min-w-0 items-center gap-2">
            <Badge :variant="item.type === 'vacancy' ? 'warning' : 'teal'">{{ typeLabel(item) }}</Badge>
            <span v-if="item.creator?.role_name" class="truncate text-xs text-slate-400">{{ item.creator.role_name }}</span>
          </div>
          <p class="truncate text-sm font-bold text-navy-internity md:text-base">{{ item.title }}</p>
          <p class="truncate text-sm text-slate-600">{{ item.content }}</p>
        </div>

        <ChevronRight
          v-if="canOpen"
          class="size-5 shrink-0 text-slate-300 transition-colors group-hover:text-teal-internity"
          aria-hidden="true"
        />
      </component>
    </div>

    <div v-if="items.length > 1" class="mt-3 flex justify-center gap-1">
      <button
        v-for="(item, index) in items"
        :key="item.id"
        type="button"
        class="rounded-full px-0.5 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-teal-internity"
        :aria-label="t('dashboard.announcements.goTo', { index: index + 1 })"
        :aria-current="current === index ? 'true' : undefined"
        @click="goTo(index)"
      >
        <span
          :class="[
            'block h-1.5 rounded-full transition-all duration-300',
            current === index ? 'w-4 bg-teal-internity' : 'w-1.5 bg-slate-300',
          ]"
        />
      </button>
    </div>
  </section>
</template>
