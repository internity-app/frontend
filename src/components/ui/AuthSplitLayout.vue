<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue'
import AuthBackdrop from '@/components/ui/AuthBackdrop.vue'

defineProps<{
  title: string
  description: string
}>()

const { t } = useI18n()
</script>

<template>
  <div class="relative isolate flex min-h-screen items-center justify-center p-4 font-sans sm:p-8">
    <AuthBackdrop />

    <div class="flex w-full max-w-6xl flex-col overflow-hidden rounded-4xl bg-white p-4 shadow-2xl shadow-navy-internity/10 md:h-192 md:flex-row md:p-6">
      <aside class="relative hidden overflow-hidden rounded-4xl bg-linear-to-br from-navy-internity via-navy-internity to-teal-internity p-10 md:flex md:w-2/5 md:flex-col">
        <div class="absolute -bottom-10 -right-10 h-96 w-96 rounded-tl-full bg-teal-internity opacity-40 mix-blend-screen" />

        <svg class="absolute left-20 top-1/2 -mt-4 h-16 w-16 text-teal-internity" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
        </svg>
        <svg class="absolute left-16 top-2/3 h-8 w-8 text-white" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
        </svg>

        <RouterLink to="/" class="relative z-10 inline-flex w-fit items-center gap-2">
          <img src="/InternityLogoTransparant.svg" :alt="t('auth.logoAlt')" class="h-9 w-9 object-contain brightness-0 invert" />
          <span class="text-xl font-bold tracking-tight text-white">Internity</span>
        </RouterLink>

        <div class="relative z-10 mt-12 max-w-sm space-y-4">
          <h1 class="text-balance text-3xl font-semibold leading-tight text-white lg:text-4xl">{{ title }}</h1>
          <p class="pr-6 text-sm font-light leading-relaxed text-white/80">{{ description }}</p>
        </div>

        <div class="absolute -bottom-4 -right-16 z-10 h-md w-md">
          <img src="/ava-internity.png" :alt="t('auth.mascotAlt')" class="h-full w-full object-contain object-bottom" />
        </div>
      </aside>

      <main class="relative flex w-full flex-col px-2 py-4 sm:px-6 md:w-3/5 md:overflow-y-auto md:px-10 md:py-6">
        <div class="flex items-center justify-between md:absolute md:right-10 md:top-6 md:z-10">
          <RouterLink to="/" class="inline-flex items-center gap-2 md:hidden">
            <img src="/InternityLogoTransparant.svg" :alt="t('auth.logoAlt')" class="h-9 w-9 object-contain" />
            <span class="text-xl font-bold tracking-tight text-navy-internity">Internity</span>
          </RouterLink>
          <LocaleSwitcher />
        </div>

        <div class="my-auto w-full py-6 md:pt-14">
          <slot />
        </div>
      </main>
    </div>
  </div>
</template>
