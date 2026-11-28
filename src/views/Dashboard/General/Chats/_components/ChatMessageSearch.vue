<script setup lang="ts">
import { computed, ref } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { Loader2, Search, X } from '@lucide/vue';
import { formatChatDayLabel, getMessagePreview } from '@/lib/domain/chat';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useChatMessageSearchQuery } from '@/hooks/Chat/chat.queries';
import { CHAT_MIN_SEARCH_LENGTH } from '@/types/Chat/chat';

const props = defineProps<{
  roomId: number;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const { t } = useI18n();

const roomIdRef = computed(() => props.roomId);
const searchInput = ref('');
const debouncedSearch = useDebounce(searchInput, 400);
const isEnabled = computed(() => debouncedSearch.value.trim().length >= CHAT_MIN_SEARCH_LENGTH);

const { data, isFetching, hasNextPage, isFetchingNextPage, fetchNextPage } = useChatMessageSearchQuery(roomIdRef, debouncedSearch, isEnabled);
const results = computed(() => data.value?.pages.flatMap((page) => page.data.items) ?? []);
</script>

<template>
  <div class="border-b border-slate-200 bg-white p-3">
    <div class="flex items-center gap-2">
      <div class="relative flex-1">
        <Search class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <Input v-model="searchInput" autofocus maxlength="100" :placeholder="t('chats.window.searchPlaceholder', { min: CHAT_MIN_SEARCH_LENGTH })" class="pl-9" />
      </div>
      <Button type="button" variant="ghost" size="icon" :title="t('chats.window.closeSearch')" @click="emit('close')">
        <X />
      </Button>
    </div>

    <div v-if="isEnabled" class="mt-3 max-h-56 space-y-1.5 overflow-y-auto">
      <p v-if="isFetching && results.length === 0" class="flex items-center justify-center gap-2 py-3 text-xs text-slate-500">
        <Loader2 class="size-3.5 animate-spin" /> {{ t('chats.window.searching') }}
      </p>
      <p v-else-if="results.length === 0" class="py-3 text-center text-xs text-slate-500">{{ t('chats.window.noSearchResults') }}</p>

      <div v-for="result in results" :key="result.id" class="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
        <p class="text-xs font-semibold text-navy-internity">
          {{ result.sender?.full_name }}
          <span class="font-normal text-slate-400">· {{ formatChatDayLabel(result.created_at) }}</span>
        </p>
        <p class="line-clamp-2 text-sm text-slate-600">{{ getMessagePreview(result) }}</p>
      </div>

      <Button v-if="hasNextPage" type="button" variant="outline" size="sm" class="w-full" :disabled="isFetchingNextPage" @click="fetchNextPage()">
        <Loader2 v-if="isFetchingNextPage" class="animate-spin" />
        {{ t('chats.index.loadMore') }}
      </Button>
    </div>
  </div>
</template>
