<script setup lang="ts">
import { formatDateLong as formatDate } from '@/lib/date';
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue';
import { Loader2, Rocket, Download, Calendar, ArrowLeft, PackageOpen } from 'lucide-vue-next';
import { useAppVersionChangelogQuery } from '@/hooks/Platform/AppVersions/appVersion.queries';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { APP_VERSION_PLATFORM_OPTIONS, APP_VERSION_PLATFORM_LABELS } from '@/types/Platform/AppVersions/appVersion';
import type { AppVersionChangelogParams, AppVersionPlatform } from '@/types/Platform/AppVersions/appVersion';

const { t } = useI18n();
const platform = ref<AppVersionPlatform | undefined>(undefined);
const params = computed<AppVersionChangelogParams>(() => (platform.value ? { platform: platform.value } : {}));

const { data, isLoading, isFetching } = useAppVersionChangelogQuery(params);
const releases = computed(() => data.value?.data ?? []);

</script>

<template>
  <div class="min-h-screen bg-slate-50">
    <header class="bg-navy-internity py-10">
      <div class="container mx-auto px-4 max-w-4xl space-y-4">
        <div class="flex items-center justify-between gap-3">
          <RouterLink to="/" class="inline-flex items-center gap-1 text-sm text-white/70 hover:text-white">
            <ArrowLeft class="w-4 h-4" /> {{ t('landing.changelog.back') }}
          </RouterLink>
          <LocaleSwitcher />
        </div>
        <div class="flex items-center gap-3">
          <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white">
            <Rocket class="w-6 h-6" />
          </div>
          <div>
            <h1 class="text-3xl font-bold text-white">{{ t('landing.changelog.title') }}</h1>
            <p class="text-sm text-white/70">{{ t('landing.changelog.subtitle') }}</p>
          </div>
        </div>
      </div>
    </header>

    <main class="container mx-auto px-4 py-10 max-w-4xl space-y-8">
      <div class="flex flex-wrap gap-2" role="group" :aria-label="t('landing.changelog.filterLabel')">
        <Button size="sm" :variant="platform === undefined ? 'navy' : 'outline'" @click="platform = undefined">{{ t('landing.changelog.all') }}</Button>
        <Button
          v-for="p in APP_VERSION_PLATFORM_OPTIONS"
          :key="p"
          size="sm"
          :variant="platform === p ? 'navy' : 'outline'"
          @click="platform = p"
        >
          {{ APP_VERSION_PLATFORM_LABELS[p] }}
        </Button>
        <Loader2 v-if="isFetching && !isLoading" class="w-4 h-4 animate-spin text-slate-400 self-center" />
      </div>

      <div v-if="isLoading" class="flex justify-center p-12">
        <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
      </div>

      <div v-else-if="releases.length === 0" class="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-center">
        <PackageOpen class="w-10 h-10 text-slate-300" />
        <p class="text-sm text-slate-500">{{ t('landing.changelog.empty') }}</p>
      </div>

      <ol v-else class="relative space-y-6 border-l-2 border-slate-200 pl-6">
        <li v-for="release in releases" :key="`${release.platform}-${release.build_number}`" class="relative">
          <span class="absolute -left-8.25 top-6 h-3 w-3 rounded-full bg-teal-internity ring-4 ring-slate-50" />

          <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-xl font-bold text-navy-internity">v{{ release.version }}</h2>
              <Badge variant="navyOutline">{{ APP_VERSION_PLATFORM_LABELS[release.platform] }}</Badge>
              <span class="text-xs text-slate-400">{{ t('landing.changelog.build', { number: release.build_number }) }}</span>
              <span v-if="release.released_at" class="ml-auto flex items-center gap-1 text-xs text-slate-500">
                <Calendar class="w-3.5 h-3.5" /> {{ formatDate(release.released_at) }}
              </span>
            </div>

            <p class="text-sm font-semibold text-slate-700">{{ release.title }}</p>

            <ul class="list-disc space-y-1 pl-5 text-sm text-slate-600">
              <li v-for="(item, index) in release.changelog" :key="index">{{ item }}</li>
            </ul>

            <Button as-child variant="outline" size="sm">
              <a :href="release.download_url" target="_blank" rel="noopener noreferrer">
                <Download class="w-4 h-4" /> {{ t('landing.changelog.download') }}
              </a>
            </Button>
          </article>
        </li>
      </ol>
    </main>
  </div>
</template>
