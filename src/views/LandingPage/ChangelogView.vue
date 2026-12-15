<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue';
import { formatDateLong as formatDate } from '@/lib/date';
import { ArrowLeft, Calendar, Download, Loader2, PackageOpen, Rocket } from '@lucide/vue';
import { useAppVersionChangelogQuery } from '@/hooks/Platform/AppVersions/appVersion.queries';
import { APP_VERSION_PLATFORM_LABELS, APP_VERSION_PLATFORM_OPTIONS } from '@/types/Platform/AppVersions/appVersion';
import type { AppVersionChangelogParams, AppVersionPlatform } from '@/types/Platform/AppVersions/appVersion';
import internityLogoTransparent from '@/assets/InternityLogoTransparant.svg';

const { t } = useI18n();
const authStore = useAuthStore();
const authTargetRoute = computed(() => ({ name: authStore.isAuthenticated ? 'dashboard' : 'login' }));
const platform = ref<AppVersionPlatform | undefined>(undefined);
const params = computed<AppVersionChangelogParams>(() => (platform.value ? { platform: platform.value } : {}));

const { data, isLoading, isFetching } = useAppVersionChangelogQuery(params);
const releases = computed(() => data.value?.data ?? []);
</script>

<template>
  <div class="flex min-h-screen flex-col bg-white text-navy-internity">
    <div class="sticky top-4 z-40 mx-auto -mb-20 w-full max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
      <header class="rounded-full border border-navy-internity bg-white px-4 py-2.5 text-navy-internity shadow-brutal-teal sm:px-6">
        <div class="flex items-center justify-between gap-4">
          <RouterLink :to="{ name: 'landing' }" class="flex shrink-0 items-center gap-2.5">
            <img :src="internityLogoTransparent" :alt="t('landing.logoAlt')" class="size-7 object-contain" />
            <span class="text-xl font-extrabold tracking-tight text-navy-internity">{{ t('landing.brand') }}</span>
          </RouterLink>

          <div class="flex items-center gap-3">
            <LocaleSwitcher />
            <RouterLink
              :to="authTargetRoute"
              class="inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-navy-internity px-5 text-sm font-semibold text-white shadow-brutal-teal-sm transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-teal-deep-internity active:translate-x-1 active:translate-y-1 active:shadow-none sm:text-base"
            >
              {{ authStore.isAuthenticated ? t('landing.nav.dashboard') : t('landing.nav.login') }}
            </RouterLink>
          </div>
        </div>
      </header>
    </div>

    <section class="relative overflow-hidden rounded-b-3xl bg-navy-internity pt-32 pb-14 text-white md:rounded-b-4xl md:pt-36 md:pb-16">
      <div class="pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-teal-internity/25 blur-3xl"></div>
      <div class="pointer-events-none absolute right-0 bottom-0 size-80 rounded-full bg-teal-deep-internity/35 blur-3xl"></div>

      <div class="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div class="mb-5">
          <RouterLink
            :to="{ name: 'landing' }"
            class="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-300 transition-colors hover:text-white"
          >
            <ArrowLeft class="size-4" />
            <span>{{ t('landing.changelog.back') }}</span>
          </RouterLink>
        </div>

        <div class="inline-flex items-center gap-2 rounded-full border border-teal-internity/40 bg-teal-internity/15 px-4 py-1.5 text-sm font-semibold text-teal-soft-internity">
          <Rocket class="size-4" />
          <span>{{ t('landing.footer.changelog') }}</span>
        </div>

        <h1 class="mt-4 text-hero-mobile font-extrabold tracking-tight text-white sm:text-7xl lg:text-hero">
          {{ t('landing.changelog.title') }}
        </h1>
        <p class="mt-2 max-w-2xl text-base text-slate-300 sm:text-xl">
          {{ t('landing.changelog.subtitle') }}
        </p>
      </div>
    </section>

    <main class="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div class="flex flex-wrap items-center gap-2.5" role="group" :aria-label="t('landing.changelog.filterLabel')">
        <button
          type="button"
          :class="[
            'cursor-pointer rounded-full border border-navy-internity px-5 py-2 text-sm font-bold transition-all duration-200',
            platform === undefined
              ? 'bg-teal-internity text-white shadow-brutal-navy-sm'
              : 'bg-white text-navy-internity hover:-translate-y-0.5 hover:bg-slate-50',
          ]"
          @click="platform = undefined"
        >
          {{ t('landing.changelog.all') }}
        </button>
        <button
          v-for="p in APP_VERSION_PLATFORM_OPTIONS"
          :key="p"
          type="button"
          :class="[
            'cursor-pointer rounded-full border border-navy-internity px-5 py-2 text-sm font-bold transition-all duration-200',
            platform === p
              ? 'bg-teal-internity text-white shadow-brutal-navy-sm'
              : 'bg-white text-navy-internity hover:-translate-y-0.5 hover:bg-slate-50',
          ]"
          @click="platform = p"
        >
          {{ APP_VERSION_PLATFORM_LABELS[p] }}
        </button>
        <Loader2 v-if="isFetching && !isLoading" class="size-4 animate-spin text-teal-internity" />
      </div>

      <div v-if="isLoading" class="flex justify-center py-16">
        <Loader2 class="size-8 animate-spin text-teal-internity" />
      </div>

      <div
        v-else-if="releases.length === 0"
        class="flex flex-col items-center gap-3 rounded-2xl border-2 border-navy-internity bg-white py-16 text-center shadow-brutal-teal"
      >
        <PackageOpen class="size-10 text-teal-internity" />
        <p class="text-sm font-medium text-slate-600 sm:text-base">{{ t('landing.changelog.empty') }}</p>
      </div>

      <ol v-else class="relative space-y-8 border-l-2 border-teal-internity/40 pl-6 sm:pl-8">
        <li v-for="release in releases" :key="`${release.platform}-${release.build_number}`" class="relative">
          <span class="absolute -left-8 top-6 size-3.5 rounded-full border-2 border-navy-internity bg-teal-internity ring-4 ring-white sm:-left-10" />

          <article class="space-y-4 rounded-2xl border-2 border-navy-internity bg-white p-6 shadow-brutal-teal sm:p-7">
            <div class="flex flex-wrap items-center gap-2.5">
              <span class="inline-flex items-center rounded-full bg-navy-internity px-4 py-1 text-base font-extrabold text-white">
                v{{ release.version }}
              </span>
              <span class="inline-flex items-center rounded-full border border-teal-internity bg-teal-soft-internity/40 px-3.5 py-1 text-xs font-bold text-navy-internity">
                {{ APP_VERSION_PLATFORM_LABELS[release.platform] }}
              </span>
              <span class="text-xs font-medium text-slate-500">
                {{ t('landing.changelog.build', { number: release.build_number }) }}
              </span>
              <span v-if="release.released_at" class="ml-auto flex items-center gap-1.5 text-xs font-medium text-slate-500 sm:text-sm">
                <Calendar class="size-4 text-teal-internity" />
                {{ formatDate(release.released_at) }}
              </span>
            </div>

            <h2 class="text-xl font-extrabold text-navy-internity sm:text-2xl">{{ release.title }}</h2>

            <ul class="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600 sm:text-base">
              <li v-for="(item, index) in release.changelog" :key="index">{{ item }}</li>
            </ul>

            <div class="pt-1">
              <a
                :href="release.download_url"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-navy-internity bg-teal-internity px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-brutal-navy-sm transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-teal-hover-internity active:translate-x-0.5 active:translate-y-0.5 active:shadow-none sm:text-sm"
              >
                <Download class="size-4" />
                {{ t('landing.changelog.download') }}
              </a>
            </div>
          </article>
        </li>
      </ol>
    </main>

    <footer class="rounded-t-3xl border-x-8 border-t-8 border-teal-internity bg-navy-internity text-white md:rounded-t-hero">
      <div class="mx-auto max-w-7xl px-4 py-8 text-center text-xs text-slate-400 sm:px-6 sm:text-sm lg:px-8">
        {{ t('landing.footer.copyright') }}
      </div>
    </footer>
  </div>
</template>
