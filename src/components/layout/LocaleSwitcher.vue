<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Check, ChevronDown, Globe } from '@lucide/vue';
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

/** Dikendalikan induk (v-model:open) supaya header hanya membuka satu dropdown sekaligus. */
const open = defineModel<boolean>('open', { default: false });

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
  <DropdownMenu v-model:open="open" :modal="false">
    <DropdownMenuTrigger as-child>
      <Button
        :variant="variant === 'compact' ? 'ghost' : 'outline'"
        size="sm"
        :class="['h-9 gap-1.5 rounded-full px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-navy-internity data-[state=open]:bg-slate-100 data-[state=open]:text-navy-internity', variant === 'compact' ? 'md:h-10' : '']"
        :aria-label="t('common.language.label')"
      >
        <Globe class="size-3.5" />
        <span class="uppercase">{{ currentLocale }}</span>
        <ChevronDown :class="['size-3 transition-transform duration-200', open ? 'rotate-180' : '']" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="w-52 rounded-xl p-1.5">
      <DropdownMenuItem
        v-for="locale in SUPPORTED_LOCALES"
        :key="locale"
        class="cursor-pointer gap-2 rounded-lg focus:bg-slate-100 focus:text-navy-internity"
        :class="currentLocale === locale ? 'font-semibold text-navy-internity' : 'text-slate-600'"
        @click="select(locale)"
      >
        <span class="w-5 text-xs font-bold uppercase">{{ locale }}</span>
        <span class="flex-1">{{ t(`common.language.${locale}`) }}</span>
        <Check v-if="currentLocale === locale" class="size-3.5 text-teal-internity" />
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
