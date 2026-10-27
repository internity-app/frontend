<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { ChevronDown, Globe } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/stores/auth';
import { useSyncLocaleMutation } from '@/hooks/Authentication/settings.mutations';
import { currentLocale, setAppLocale, SUPPORTED_LOCALES } from '@/lib/locale';
import type { AppLocale } from '@/types/Authentication/Auth';

/**
 * `default` untuk halaman publik (landing, login, dan sejenisnya), `compact` untuk header dashboard.
 */
withDefaults(defineProps<{
  variant?: 'default' | 'compact';
}>(), {
  variant: 'default',
});

const { t } = useI18n();
const authStore = useAuthStore();
const { mutate: syncLocale } = useSyncLocaleMutation();

const select = (locale: AppLocale) => {
  if (locale === currentLocale.value) return;
  setAppLocale(locale);
  if (authStore.isAuthenticated && authStore.hasPermission('auth:update')) syncLocale(locale);
};
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button
        variant="outline"
        size="sm"
        :class="variant === 'compact' ? 'h-9 gap-1.5 rounded-full px-3 text-xs font-semibold md:h-10' : 'h-9 gap-1.5 rounded-full px-3 text-xs font-semibold'"
        :aria-label="t('common.language.label')"
      >
        <Globe class="w-3.5 h-3.5 text-slate-500" />
        <span class="uppercase">{{ currentLocale }}</span>
        <ChevronDown class="w-3 h-3 text-slate-500" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="w-44">
      <DropdownMenuItem
        v-for="locale in SUPPORTED_LOCALES"
        :key="locale"
        class="cursor-pointer gap-2"
        :class="{ 'bg-slate-100 font-semibold': currentLocale === locale }"
        @click="select(locale)"
      >
        <span class="w-5 text-xs font-bold uppercase text-slate-500">{{ locale }}</span>
        {{ t(`common.language.${locale}`) }}
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
