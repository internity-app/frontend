<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { Loader2, MessageSquarePlus, MessagesSquare, Search, SearchX, SlidersHorizontal } from '@lucide/vue';
import { useAuthStore } from '@/lib/stores/auth';
import { flattenChatRooms } from '@/lib/domain/chat';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useChatFiltersQuery, useChatRoomsInfiniteQuery } from '@/hooks/Chat/chat.queries';
import { CHAT_ROOM_TAB_OPTIONS } from '@/types/Chat/chat';
import type { ChatRoomFilters, ChatRoomTab } from '@/types/Chat/chat';
import ChatEmptyState from './ChatEmptyState.vue';
import ChatRoomListItem from './ChatRoomListItem.vue';

defineProps<{
  activeRoomId: number | null;
}>();

const emit = defineEmits<{
  (e: 'select', roomId: number): void;
  (e: 'new-chat'): void;
  (e: 'manage-filters'): void;
}>();

const LOAD_MORE_THRESHOLD_PX = 160;
const SKELETON_ROWS = 6;

const { t } = useI18n();

const authStore = useAuthStore();
const currentUserId = computed(() => authStore.user?.id ?? null);

const tab = ref<ChatRoomTab>('all');
const filterId = ref<number | null>(null);
const searchInput = ref('');
const debouncedSearch = useDebounce(searchInput, 400);

const filters = computed<ChatRoomFilters>(() => {
  const value: ChatRoomFilters = { filter: tab.value };
  if (filterId.value) value.filter_id = filterId.value;
  if (debouncedSearch.value.trim()) value.search = debouncedSearch.value.trim();
  return value;
});

const { data, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } = useChatRoomsInfiniteQuery(filters);
const { data: filtersData } = useChatFiltersQuery();

const rooms = computed(() => flattenChatRooms(data.value));
const customFilters = computed(() => filtersData.value?.data ?? []);
const isFiltering = computed(() => tab.value !== 'all' || !!filterId.value || !!debouncedSearch.value.trim());

watch(customFilters, (list) => {
  if (filterId.value && !list.some((filter) => filter.id === filterId.value)) filterId.value = null;
});

const selectTab = (value: ChatRoomTab) => {
  tab.value = value;
  filterId.value = null;
};

const selectFilter = (id: number) => {
  filterId.value = filterId.value === id ? null : id;
  if (filterId.value) tab.value = 'all';
};

const handleScroll = (event: Event) => {
  const element = event.target as HTMLElement;
  if (element.scrollHeight - element.scrollTop - element.clientHeight < LOAD_MORE_THRESHOLD_PX && hasNextPage.value && !isFetchingNextPage.value) {
    fetchNextPage();
  }
};
</script>

<template>
  <div class="flex h-full min-h-0 flex-col bg-white">
    <div class="space-y-3 border-b border-slate-200 p-4">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-lg font-bold text-navy-internity">{{ t('chats.index.title') }}</h2>
        <div class="flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon" :title="t('chats.list.manageFilters')" @click="emit('manage-filters')">
            <SlidersHorizontal />
          </Button>
          <Button type="button" variant="navy" size="icon" :title="t('chats.list.newChat')" @click="emit('new-chat')">
            <MessageSquarePlus />
          </Button>
        </div>
      </div>

      <div class="relative">
        <Search class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <Input v-model="searchInput" :placeholder="t('chats.list.searchPlaceholder')" class="pl-9" />
      </div>

      <div class="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1">
        <Button
          v-for="option in CHAT_ROOM_TAB_OPTIONS"
          :key="option.value"
          type="button"
          :variant="tab === option.value && !filterId ? 'teal' : 'outline'"
          size="xs"
          class="rounded-full"
          @click="selectTab(option.value)"
        >
          {{ t(`chats.list.tabs.${option.value}`) }}
        </Button>
        <Button
          v-for="filter in customFilters"
          :key="filter.id"
          type="button"
          :variant="filterId === filter.id ? 'navy' : 'outline'"
          size="xs"
          class="rounded-full"
          @click="selectFilter(filter.id)"
        >
          {{ filter.name }}
        </Button>
      </div>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto" @scroll.passive="handleScroll">
      <div v-if="isLoading" class="divide-y divide-slate-100" aria-hidden="true">
        <div v-for="row in SKELETON_ROWS" :key="row" class="flex animate-pulse items-center gap-3 px-4 py-3">
          <div class="size-10 shrink-0 rounded-full bg-slate-100"></div>
          <div class="flex-1 space-y-2">
            <div class="h-3 w-2/3 rounded bg-slate-100"></div>
            <div class="h-3 w-1/2 rounded bg-slate-100"></div>
          </div>
        </div>
      </div>

      <ChatEmptyState v-else-if="rooms.length === 0 && isFiltering" :icon="SearchX" :title="t('chats.list.noMatch')" />

      <ChatEmptyState v-else-if="rooms.length === 0" :icon="MessagesSquare" :title="t('chats.list.emptyTitle')" :description="t('chats.list.empty')">
        <Button type="button" variant="navy" @click="emit('new-chat')">
          <MessageSquarePlus /> {{ t('chats.index.startChat') }}
        </Button>
      </ChatEmptyState>

      <div v-else class="divide-y divide-slate-100">
        <ChatRoomListItem
          v-for="room in rooms"
          :key="room.id"
          :room="room"
          :active="activeRoomId === room.id"
          :current-user-id="currentUserId"
          @select="emit('select', $event)"
        />
      </div>

      <div v-if="isFetchingNextPage" class="flex justify-center py-3">
        <Loader2 class="size-4 animate-spin text-slate-400" />
      </div>
    </div>
  </div>
</template>
