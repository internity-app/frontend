<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter, type RouteLocationRaw } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { Loader2, Search } from 'lucide-vue-next';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/stores/auth';
import { useGlobalSearchQuery } from '@/hooks/Search/search.queries';
import { useGlobalSearchAccess } from '@/composables/Search/useGlobalSearchAccess';
import { GLOBAL_SEARCH_MIN_LENGTH } from '@/types/Search/search';
import type { GlobalSearchCategory, GlobalSearchParams } from '@/types/Search/search';

interface SearchEntry {
  key: string;
  group: string;
  title: string;
  subtitle: string;
  to: RouteLocationRaw;
}

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();
const { availableCategories } = useGlobalSearchAccess();

const searchInput = ref('');
const category = ref<GlobalSearchCategory>('all');
const debouncedSearch = useDebounce(searchInput, 400);

const isEnabled = computed(() => props.open && debouncedSearch.value.trim().length >= GLOBAL_SEARCH_MIN_LENGTH);
const params = computed<GlobalSearchParams>(() => ({ query: debouncedSearch.value.trim(), category: category.value }));
const { data, isFetching } = useGlobalSearchQuery(params, isEnabled);

const isAllowed = (to: RouteLocationRaw): boolean => {
  const { meta } = router.resolve(to);
  const roleTypes = Array.isArray(meta.roleType) ? meta.roleType : [];
  if (roleTypes.length > 0 && !roleTypes.some((type) => authStore.hasRoleType(String(type)))) return false;
  const permissions = [meta.permission].flat().filter((permission): permission is string => typeof permission === 'string');
  return permissions.length === 0 || permissions.some((permission) => authStore.hasPermission(permission));
};

const entries = computed<SearchEntry[]>(() => {
  const categories = data.value?.data?.categories;
  if (!categories) return [];

  const list: SearchEntry[] = [
    ...(categories.students ?? []).map((item) => ({
      key: `student-${item.id}`,
      group: t('layout.search.categories.students'),
      title: item.name ?? '-',
      subtitle: [item.student_number, item.class_name, item.major_name].filter(Boolean).join(' · '),
      to: { name: 'school.students.detail', params: { id: item.id } },
    })),
    ...(categories.companies ?? []).map((item) => ({
      key: `company-${item.id}`,
      group: t('layout.search.categories.companies'),
      title: item.name,
      subtitle: [item.email, item.website].filter(Boolean).join(' · '),
      to: { name: 'school.companies.detail', params: { id: item.id } },
    })),
    ...(categories.classes ?? []).map((item) => ({
      key: `class-${item.id}`,
      group: t('layout.search.categories.classes'),
      title: item.name,
      subtitle: item.major_name ?? '',
      to: { name: 'school.classes-config' },
    })),
    ...(categories.majors ?? []).map((item) => ({
      key: `major-${item.id}`,
      group: t('layout.search.categories.majors'),
      title: item.name,
      subtitle: item.code,
      to: { name: 'school.classes-config' },
    })),
    ...(categories.announcements ?? []).map((item) => ({
      key: `announcement-${item.id}`,
      group: t('layout.search.categories.announcements'),
      title: item.title,
      subtitle: '',
      to: { name: 'school.announcements' },
    })),
    ...(categories.supervisors ?? []).map((item) => ({
      key: `supervisor-${item.id}`,
      group: t('layout.search.categories.supervisors'),
      title: item.name ?? '-',
      subtitle: item.employee_number ?? '',
      to: { name: 'school.supervisors.edit', params: { id: item.id } },
    })),
  ];

  return list.filter((entry) => isAllowed(entry.to));
});

const groupedEntries = computed(() => {
  const groups = new Map<string, SearchEntry[]>();
  entries.value.forEach((entry) => groups.set(entry.group, [...(groups.get(entry.group) ?? []), entry]));
  return [...groups.entries()];
});

const showHint = computed(() => searchInput.value.trim().length < GLOBAL_SEARCH_MIN_LENGTH);

watch(() => props.open, (isOpen) => {
  if (!isOpen) return;
  searchInput.value = '';
  category.value = 'all';
});

const openEntry = (entry: SearchEntry) => {
  emit('update:open', false);
  router.push(entry.to);
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <Search class="w-5 h-5 text-teal-internity" />
          {{ t('layout.search.title') }}
        </DialogTitle>
        <DialogDescription>{{ t('layout.search.description') }}</DialogDescription>
      </DialogHeader>

      <Input v-model="searchInput" :placeholder="t('layout.search.placeholder', { min: GLOBAL_SEARCH_MIN_LENGTH })" autofocus />

      <div class="flex flex-wrap gap-1.5">
        <Button
          v-for="option in availableCategories"
          :key="option"
          type="button"
          :variant="category === option ? 'teal' : 'secondary'"
          size="xs"
          class="rounded-full"
          @click="category = option"
        >
          {{ t(`layout.search.categories.${option}`) }}
        </Button>
      </div>

      <div class="max-h-96 overflow-y-auto">
        <p v-if="showHint" class="py-6 text-center text-sm text-slate-500">{{ t('layout.search.hint') }}</p>
        <div v-else-if="isFetching" class="flex justify-center py-6">
          <Loader2 class="w-5 h-5 animate-spin text-teal-internity" />
        </div>
        <p v-else-if="entries.length === 0" class="py-6 text-center text-sm text-slate-500">{{ t('layout.search.empty') }}</p>

        <div v-else class="space-y-4">
          <section v-for="[group, items] in groupedEntries" :key="group">
            <h4 class="mb-1 text-xs font-bold uppercase text-slate-500">{{ group }}</h4>
            <Button
              v-for="entry in items"
              :key="entry.key"
              type="button"
              variant="ghost"
              class="h-auto w-full flex-col items-start gap-0 px-3 py-2 font-normal"
              @click="openEntry(entry)"
            >
              <span class="truncate text-sm font-semibold text-navy-internity">{{ entry.title }}</span>
              <span v-if="entry.subtitle" class="truncate text-xs text-slate-500">{{ entry.subtitle }}</span>
            </Button>
          </section>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
