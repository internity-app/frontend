<script setup lang="ts">
import { computed, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { CircleHelp } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { useGuidedTour } from '@/composables/Tour/useGuidedTour';
import { Badge } from '@/components/ui/badge';
import mascotImg from '@/assets/male-internity-mascot.webp';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: Component;
  badge?: string;
}

const props = defineProps<PageHeaderProps>();

const { t } = useI18n();
const { hasPageTour, startPageTour } = useGuidedTour();

const badgeText = computed(() => props.badge || props.title);

const STAR = 'M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41Z';
</script>

<template>
  <div class="relative flex min-h-44 w-full items-center overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
    <Button
      v-if="hasPageTour"
      type="button"
      variant="outline"
      size="icon-sm"
      class="absolute right-4 top-4 z-20 rounded-full"
      :title="t('tour.ui.pageGuide')"
      @click="startPageTour"
    >
      <CircleHelp class="size-4" />
    </Button>

    <svg
      class="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-140 md:block"
      viewBox="0 0 560 200"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
    >
      <circle cx="370" cy="110" r="280" class="fill-teal-soft-internity/35" />
      <circle cx="430" cy="210" r="200" class="fill-teal-soft-internity/80" />
      <circle cx="510" cy="240" r="160" class="fill-teal-internity" />
      <path :d="STAR" transform="translate(120 30)" class="fill-teal-internity" />
      <path :d="STAR" transform="translate(496 28) scale(0.67)" class="fill-teal-internity/60" />
      <path :d="STAR" transform="translate(160 146) scale(0.5)" class="fill-teal-internity/50" />
    </svg>

    <img
      :src="mascotImg"
      alt=""
      class="pointer-events-none absolute right-10 top-3 hidden h-56 object-contain object-top md:block lg:right-16 lg:h-60"
    />

    <div class="relative z-10 flex w-full flex-col px-6 py-6 md:px-8 md:py-7">
      <div class="flex w-full flex-col items-start gap-2 md:w-3/5 md:gap-2.5 xl:w-2/3">
        <Badge variant="teal" class="border-teal-internity/25 bg-teal-internity/10 px-3 py-1 text-xs font-semibold text-teal-dark-internity md:text-sm">
          {{ badgeText }}
        </Badge>

        <h1 class="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-navy-internity md:text-3xl">
          <component :is="icon" v-if="icon" :size="26" class="shrink-0 text-navy-internity" />
          {{ title }}
        </h1>

        <p v-if="subtitle" class="text-sm leading-relaxed text-slate-600 md:text-base">
          {{ subtitle }}
        </p>

        <div
          v-if="$slots.action"
          class="mt-3 grid w-full grid-cols-2 gap-2 *:h-auto *:min-h-9 *:w-full *:whitespace-normal *:text-center *:odd:last:col-span-2 md:flex md:*:whitespace-nowrap md:w-auto md:flex-wrap md:items-center md:gap-2.5 md:*:w-auto md:*:odd:last:col-span-1"
        >
          <slot name="action"></slot>
        </div>
      </div>
    </div>
  </div>
</template>
