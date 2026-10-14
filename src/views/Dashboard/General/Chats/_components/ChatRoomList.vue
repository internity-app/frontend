<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { BellOff, Check, CheckCheck, Loader2, MessageSquarePlus, Pin, Search, SlidersHorizontal } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { flattenChatRooms } from '@/lib/chatCache';
import { formatChatListTime, getMessagePreview } from '@/lib/chat';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useChatFiltersQuery, useChatRoomsInfiniteQuery } from '@/hooks/Chat/chat.queries';
import { CHAT_ROOM_TAB_OPTIONS } from '@/types/Chat/chat';
import type { ChatRoom, ChatRoomFilters, ChatRoomTab } from '@/types/Chat/chat';
import ChatAvatar from './ChatAvatar.vue';

defineProps<{
  activeRoomId: number | null;
}>();

const emit = defineEmits<{
  (e: 'select', roomId: number): void;
  (e: 'new-chat'): void;
  (e: 'manage-filters'): void;
}>();

const LOAD_MORE_THRESHOLD_PX = 160;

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

const previewText = (room: ChatRoom): string => {
  const last = room.last_message;
  if (!last) return room.type === 'group' ? t('chats.list.groupCreated') : t('chat.noMessages');
  const text = getMessagePreview(last);
  if (room.type === 'group' && last.sender_name && last.message_type !== 'system') {
    return last.sender_id === currentUserId.value
      ? t('chats.list.you', { text })
      : t('chats.list.senderPreview', { name: last.sender_name, text });
  }
  return text;
};

const showOwnTicks = (room: ChatRoom): boolean =>
  room.type === 'private' && !!room.last_message && room.last_message.sender_id === currentUserId.value && !room.last_message.is_deleted;
</script>

<template>
  <div class="flex h-full min-h-0 flex-col bg-white">
    <div class="space-y-3 border-b border-slate-200 p-3">
      <div class="flex items-center gap-2">
        <div class="relative flex-1">
          <Search class="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-slate-400" />
          <Input v-model="searchInput" :placeholder="t('chats.list.searchPlaceholder')" class="pl-9" />
        </div>
        <Button type="button" variant="navy" size="icon" :title="t('chats.list.newChat')" @click="emit('new-chat')">
          <MessageSquarePlus class="w-4 h-4" />
        </Button>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="option in CHAT_ROOM_TAB_OPTIONS"
          :key="option.value"
          type="button"
          :class="[
            'rounded-full px-3 py-1 text-xs font-medium transition-colors',
            tab === option.value && !filterId ? 'bg-teal-internity text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
          ]"
          @click="selectTab(option.value)"
        >
          {{ t(`chats.list.tabs.${option.value}`) }}
        </button>
        <button
          v-for="filter in customFilters"
          :key="filter.id"
          type="button"
          :class="[
            'rounded-full px-3 py-1 text-xs font-medium transition-colors',
            filterId === filter.id ? 'bg-navy-internity text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
          ]"
          @click="selectFilter(filter.id)"
        >
          {{ filter.name }}
        </button>
        <button type="button" :title="t('chats.list.manageFilters')" class="rounded-full p-1.5 text-slate-500 hover:bg-slate-100" @click="emit('manage-filters')">
          <SlidersHorizontal class="w-4 h-4" />
        </button>
      </div>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto" @scroll.passive="handleScroll">
      <div v-if="isLoading" class="flex justify-center py-10">
        <Loader2 class="w-6 h-6 animate-spin text-teal-internity" />
      </div>

      <p v-else-if="rooms.length === 0" class="px-6 py-10 text-center text-sm text-slate-500">
        {{ t('chats.list.empty') }}
      </p>

      <button
        v-for="room in rooms"
        :key="room.id"
        type="button"
        :class="[
          'flex w-full items-center gap-3 border-b border-slate-100 px-3 py-3 text-left transition-colors hover:bg-slate-50',
          activeRoomId === room.id ? 'bg-teal-internity/5' : '',
        ]"
        @click="emit('select', room.id)"
      >
        <ChatAvatar
          :name="room.name"
          :src="room.avatar"
          :is-group="room.type === 'group'"
          :online="room.type === 'group' ? null : (room.counterpart?.is_online ?? false)"
        />

        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-2">
            <p :class="['truncate text-sm text-navy-internity', room.unread_count > 0 ? 'font-bold' : 'font-semibold']">{{ room.name }}</p>
            <span :class="['shrink-0 text-xs', room.unread_count > 0 ? 'font-semibold text-teal-internity' : 'text-slate-400']">
              {{ formatChatListTime(room.last_message?.created_at ?? room.created_at) }}
            </span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <p class="flex min-w-0 items-center gap-1 text-xs text-slate-500">
              <template v-if="showOwnTicks(room)">
                <Check v-if="room.last_message?.status === 'sent'" class="w-3.5 h-3.5 shrink-0" />
                <CheckCheck v-else :class="['w-3.5 h-3.5 shrink-0', room.last_message?.status === 'read' ? 'text-sky-500' : '']" />
              </template>
              <span class="truncate">{{ previewText(room) }}</span>
            </p>
            <div class="flex shrink-0 items-center gap-1">
              <BellOff v-if="room.is_muted" class="w-3.5 h-3.5 text-slate-400" />
              <Pin v-if="room.is_pinned" class="w-3.5 h-3.5 text-slate-400" />
              <span
                v-if="room.unread_count > 0"
                :class="['rounded-full px-2 py-0.5 text-xs font-bold text-white', room.is_muted ? 'bg-slate-400' : 'bg-teal-internity']"
              >
                {{ room.unread_count > 99 ? '99+' : room.unread_count }}
              </span>
            </div>
          </div>
        </div>
      </button>

      <div v-if="isFetchingNextPage" class="flex justify-center py-3">
        <Loader2 class="w-4 h-4 animate-spin text-slate-400" />
      </div>
    </div>
  </div>
</template>
