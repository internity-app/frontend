<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue'
import AuthBackdrop from '@/components/layout/AuthBackdrop.vue'
import authStudentsImg from '@/assets/duo-internity-maskot.webp'
import internityLogoTransparent from '@/assets/InternityLogoTransparant.svg'

withDefaults(defineProps<{
  title: string
  description: string
  wide?: boolean
}>(), {
  wide: false,
})

const { t } = useI18n()

const STAR_PATH = 'M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z'
</script>

<template>
  <div class="relative isolate flex min-h-screen items-center justify-center p-4 font-sans sm:p-8">
    <AuthBackdrop />

    <div :class="['flex w-full rounded-4xl bg-white p-4 shadow-2xl shadow-navy-internity/10 md:min-h-160 md:p-6', wide ? 'max-w-6xl' : 'max-w-5xl']">
      <aside
        :class="[
          'relative hidden shrink-0 overflow-hidden rounded-4xl bg-linear-to-br from-navy-internity via-navy-internity to-teal-internity md:block',
          wide ? 'md:w-2/5' : 'md:w-1/2',
        ]"
      >
        <div class="absolute -right-10 -bottom-10 h-3/4 w-4/5 rounded-tl-full bg-teal-internity/40" />

        <svg class="absolute top-4/9 left-12 size-16 text-teal-internity" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path :d="STAR_PATH" />
        </svg>
        <svg class="absolute top-7/10 left-14 size-8 text-white" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path :d="STAR_PATH" />
        </svg>
        <svg class="absolute top-9/25 left-2/5 size-6 text-white" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path :d="STAR_PATH" />
        </svg>

        <div :class="['relative z-10 pt-28', wide ? 'px-10' : 'px-12']">
          <h1 class="text-4xl font-semibold tracking-wide text-balance text-white">{{ title }}</h1>
          <p class="mt-5 max-w-90 text-sm leading-relaxed font-light text-white/80">{{ description }}</p>
        </div>

        <img
          :src="authStudentsImg"
          :alt="t('auth.illustrationAlt')"
          class="absolute right-0 bottom-2 z-10 h-3/5 max-h-110 w-auto object-contain object-bottom"
        />
        <svg class="absolute top-2/5 right-3.5 z-20 size-8 text-white" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path :d="STAR_PATH" />
        </svg>
      </aside>

      <main :class="['flex min-w-0 flex-1 flex-col px-2 py-4 sm:px-8 md:py-6', wide ? 'md:px-10' : 'md:px-12']">
        <header class="flex items-center justify-between md:pt-6">
          <RouterLink to="/" class="inline-flex items-center gap-2">
            <img :src="internityLogoTransparent" :alt="t('auth.logoAlt')" class="size-9 object-contain" />
            <span class="text-xl font-bold tracking-tight text-navy-internity">Internity</span>
          </RouterLink>
          <LocaleSwitcher />
        </header>

        <div class="flex flex-1 flex-col justify-center py-10">
          <slot />
        </div>

        <footer v-if="$slots.footer" class="flex justify-center">
          <slot name="footer" />
        </footer>
      </main>
    </div>
  </div>
</template>
