<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue'
import authScenicBackdrop from '@/assets/auth-scenic-backdrop.svg'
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
</script>

<template>
  <div class="relative isolate flex min-h-screen items-center justify-center bg-linear-to-br from-teal-soft-internity/35 via-slate-50 to-teal-soft-internity/55 p-4 font-sans sm:p-6 lg:p-8">
    <div :class="['flex w-full overflow-hidden rounded-3xl bg-white p-3 shadow-2xl shadow-navy-internity/10 sm:p-5 md:min-h-172', wide ? 'max-w-6xl' : 'max-w-5xl']">
      <main :class="['flex min-w-0 flex-1 flex-col px-3 py-3 sm:px-6 md:py-4', wide ? 'lg:px-8' : 'lg:px-10']">
        <header class="flex items-center justify-between">
          <RouterLink to="/" class="inline-flex items-center gap-2">
            <img :src="internityLogoTransparent" :alt="t('auth.logoAlt')" class="size-7 object-contain sm:size-8" />
            <span class="text-lg font-bold tracking-tight text-navy-internity sm:text-xl">Internity</span>
          </RouterLink>
          <LocaleSwitcher />
        </header>

        <div class="flex flex-1 flex-col justify-center py-8 sm:py-10">
          <slot />
        </div>

        <footer v-if="$slots.footer" class="flex justify-center pt-1 pb-2">
          <slot name="footer" />
        </footer>
      </main>

      <aside
        :class="[
          'relative hidden shrink-0 flex-col justify-between overflow-hidden rounded-3xl bg-navy-internity md:flex',
          wide ? 'md:w-5/12 lg:w-11/24' : 'md:w-1/2',
        ]"
      >
        <img
          :src="authScenicBackdrop"
          alt=""
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 size-full object-cover object-bottom select-none"
        />

        <div class="pointer-events-none absolute inset-x-0 top-0 h-52 bg-linear-to-b from-navy-internity/85 via-navy-internity/35 to-transparent" aria-hidden="true" />

        <div class="relative z-10 px-7 pt-8 lg:px-9 lg:pt-9">
          <h1 class="text-2xl font-bold tracking-tight text-balance text-white lg:text-3xl">{{ title }}</h1>
          <p class="mt-2.5 max-w-md text-sm leading-relaxed text-white/95">{{ description }}</p>
        </div>

        <div class="relative z-10 mt-auto flex justify-center px-6 pt-4 pb-6">
          <img
            :src="authStudentsImg"
            :alt="t('auth.illustrationAlt')"
            class="h-72 w-auto object-contain object-bottom drop-shadow-md lg:h-96"
          />
        </div>
      </aside>
    </div>
  </div>
</template>
