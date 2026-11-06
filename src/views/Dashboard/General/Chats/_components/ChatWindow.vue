<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { ArrowLeft, CheckSquare, Info, Loader2, MessageSquareDashed, Search, Trash2, X } from '@lucide/vue';
import { useAuthStore } from '@/stores/auth';
import { useChatStore } from '@/stores/chat';
import { confirmThen } from '@/lib/confirm';
import { flattenChatMessages, formatChatDayLabel, formatChatLastSeen, getMessagePreview, resetChatRoomUnread } from '@/lib/chat';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useChatMessageSearchQuery, useChatMessagesInfiniteQuery, useChatRoomDetailQuery } from '@/hooks/Chat/chat.queries';
import {
  useDeleteChatMessagesMutation,
  useDiscardFailedChatMessage,
  useSendChatMessageMutation,
  useUpdateChatMessageMutation,
} from '@/hooks/Chat/chat.mutations';
import { CHAT_MIN_SEARCH_LENGTH } from '@/types/Chat/chat';
import type { ChatMessage, SendChatMessagePayload } from '@/types/Chat/chat';
import ChatAvatar from './ChatAvatar.vue';
import ChatComposer from './ChatComposer.vue';
import ChatMessageBubble from './ChatMessageBubble.vue';

const props = defineProps<{
  roomId: number;
}>();

const emit = defineEmits<{
  (e: 'back'): void;
  (e: 'open-info'): void;
}>();

const MAX_BATCH_DELETE = 100;
const NEAR_BOTTOM_PX = 120;
const LOAD_OLDER_THRESHOLD_PX = 80;

const { t } = useI18n();
const queryClient = useQueryClient();
const authStore = useAuthStore();
const chatStore = useChatStore();

const roomIdRef = computed(() => props.roomId);
const currentUserId = computed(() => authStore.user?.id ?? null);

const { data: detailData } = useChatRoomDetailQuery(roomIdRef);
const { data: messagesData, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } = useChatMessagesInfiniteQuery(roomIdRef);

const { mutate: sendMessage, isPending: isSending } = useSendChatMessageMutation();
const { mutate: updateMessage, isPending: isUpdating } = useUpdateChatMessageMutation();
const { mutate: deleteMessages, isPending: isDeleting } = useDeleteChatMessagesMutation();
const discardFailedMessage = useDiscardFailedChatMessage();

const room = computed(() => detailData.value?.data ?? null);
const isGroup = computed(() => room.value?.type === 'group');
const isRoomAdmin = computed(() => room.value?.members.some((member) => member.id === currentUserId.value && member.is_admin) ?? false);
const messages = computed(() => flattenChatMessages(messagesData.value));
const isLeft = computed(() => !!messagesData.value?.pages[0]?.data.meta.is_left);

const counterpart = computed(() => room.value?.members.find((member) => member.id !== currentUserId.value) ?? null);

const subtitle = computed(() => {
  if (!room.value) return '';
  if (isGroup.value) return t('chats.window.membersCount', { count: room.value.members_count });
  if (!counterpart.value) return '';
  return counterpart.value.is_online ? t('chats.window.online') : formatChatLastSeen(counterpart.value.last_seen);
});

const isSelecting = ref(false);
const selectedIds = ref<number[]>([]);

const exitSelection = () => {
  isSelecting.value = false;
  selectedIds.value = [];
};

const startSelection = () => {
  editingMessage.value = null;
  isSelecting.value = true;
};

const toggleSelect = (message: ChatMessage) => {
  if (selectedIds.value.includes(message.id)) {
    selectedIds.value = selectedIds.value.filter((id) => id !== message.id);
  } else if (selectedIds.value.length < MAX_BATCH_DELETE) {
    selectedIds.value = [...selectedIds.value, message.id];
  }
};

const handleDeleteSelected = () => {
  if (selectedIds.value.length === 0) return;
  confirmThen({
    title: t('chats.window.deleteTitle'),
    message: t('chats.window.deleteMany', { count: selectedIds.value.length }),
  }, () => deleteMessages({ roomId: props.roomId, messageIds: selectedIds.value }, { onSuccess: exitSelection }));
};

const scroller = ref<HTMLDivElement | null>(null);
const editingMessage = ref<ChatMessage | null>(null);
const isSearchOpen = ref(false);
const searchInput = ref('');
const debouncedSearch = useDebounce(searchInput, 400);
const isSearchEnabled = computed(() => isSearchOpen.value && debouncedSearch.value.trim().length >= CHAT_MIN_SEARCH_LENGTH);
const { data: searchData, isFetching: isSearching, hasNextPage: hasMoreResults, isFetchingNextPage: isFetchingMoreResults, fetchNextPage: fetchMoreResults } = useChatMessageSearchQuery(roomIdRef, debouncedSearch, isSearchEnabled);
const searchResults = computed(() => searchData.value?.pages.flatMap((page) => page.data.items) ?? []);

const messageGroups = computed(() => {
  const groups: Array<{ label: string; items: ChatMessage[] }> = [];
  messages.value.forEach((message) => {
    const label = formatChatDayLabel(message.created_at);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(message);
    else groups.push({ label, items: [message] });
  });
  return groups;
});

const isNearBottom = (): boolean => {
  const element = scroller.value;
  if (!element) return true;
  return element.scrollHeight - element.scrollTop - element.clientHeight < NEAR_BOTTOM_PX;
};

const scrollToBottom = () => {
  nextTick(() => {
    if (scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight;
  });
};

let stickToBottom = true;
let previousScrollHeight = 0;

const handleScroll = () => {
  const element = scroller.value;
  if (!element) return;
  stickToBottom = isNearBottom();

  if (element.scrollTop < LOAD_OLDER_THRESHOLD_PX && hasNextPage.value && !isFetchingNextPage.value) {
    previousScrollHeight = element.scrollHeight;
    fetchNextPage();
  }
};

watch(isFetchingNextPage, (fetching, wasFetching) => {
  if (wasFetching && !fetching) {
    nextTick(() => {
      if (scroller.value && previousScrollHeight) {
        scroller.value.scrollTop = scroller.value.scrollHeight - previousScrollHeight;
        previousScrollHeight = 0;
      }
    });
  }
});

watch(
  () => messages.value[messages.value.length - 1]?.id,
  (_lastId, previousId) => {
    if (previousId === undefined || stickToBottom) {
      scrollToBottom();
      return;
    }
    const last = messages.value[messages.value.length - 1];
    if (last?.sender?.id === currentUserId.value) scrollToBottom();
  }
);

watch(
  () => props.roomId,
  (roomId) => {
    chatStore.setActiveRoom(roomId);
    editingMessage.value = null;
    exitSelection();
    isSearchOpen.value = false;
    searchInput.value = '';
    stickToBottom = true;
    scrollToBottom();
  },
  { immediate: true }
);

watch(
  () => messagesData.value?.pages.length,
  (pageCount, previousCount) => {
    if (pageCount && !previousCount) {
      resetChatRoomUnread(queryClient, props.roomId);
      scrollToBottom();
    }
  }
);

onBeforeUnmount(() => {
  chatStore.setActiveRoom(null);
});

const handleSend = (payload: SendChatMessagePayload) => {
  stickToBottom = true;
  sendMessage({ roomId: props.roomId, payload });
};

const handleSaveEdit = (messageId: number, message: string) => {
  updateMessage({ messageId, message }, { onSuccess: () => (editingMessage.value = null) });
};

const handleDelete = (message: ChatMessage) => {
  confirmThen({ title: t('chats.window.deleteTitle'), message: t('chats.window.deleteOne') }, () => deleteMessages({ roomId: props.roomId, messageIds: [message.id] }));
};

const handleRetry = (message: ChatMessage) => {
  const entry = discardFailedMessage(props.roomId, message.id);
  if (entry) sendMessage({ roomId: entry.roomId, payload: entry.payload });
};

const handleDiscard = (message: ChatMessage) => {
  discardFailedMessage(props.roomId, message.id);
};

const closeSearch = () => {
  isSearchOpen.value = false;
  searchInput.value = '';
};
</script>

<template>
  <div class="flex h-full min-h-0 flex-col bg-slate-50">
    <header class="flex items-center gap-3 border-b border-slate-200 bg-white px-3 py-3">
      <Button type="button" variant="ghost" size="icon-sm" class="md:hidden" @click="emit('back')">
        <ArrowLeft class="size-5" />
      </Button>

      <template v-if="room">
        <ChatAvatar
          :name="room.name"
          :src="room.avatar"
          :is-group="isGroup"
          :online="isGroup ? null : (counterpart?.is_online ?? false)"
        />
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-bold text-navy-internity">{{ room.name }}</p>
          <p :class="['truncate text-xs', !isGroup && counterpart?.is_online ? 'text-green-600' : 'text-slate-500']">{{ subtitle }}</p>
        </div>
      </template>
      <div v-else class="flex-1">
        <Loader2 class="w-5 h-5 animate-spin text-teal-internity" />
      </div>

      <Button type="button" variant="ghost" size="icon-sm" :title="t('chats.window.selectMessages')" @click="startSelection">
        <CheckSquare class="size-5" />
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" :title="t('chats.window.searchMessages')" @click="isSearchOpen = !isSearchOpen">
        <Search class="size-5" />
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" :title="t('chats.window.roomInfo')" @click="emit('open-info')">
        <Info class="size-5" />
      </Button>
    </header>

    <div v-if="isSearchOpen" class="border-b border-slate-200 bg-white p-3">
      <div class="flex items-center gap-2">
        <Input v-model="searchInput" :placeholder="t('chats.window.searchPlaceholder', { min: CHAT_MIN_SEARCH_LENGTH })" class="flex-1" />
        <Button type="button" variant="ghost" size="icon-sm" @click="closeSearch">
          <X class="size-4" />
        </Button>
      </div>
      <div v-if="isSearchEnabled" class="mt-2 max-h-48 space-y-1 overflow-y-auto">
        <p v-if="isSearching" class="py-2 text-center text-xs text-slate-500">{{ t('chats.window.searching') }}</p>
        <p v-else-if="searchResults.length === 0" class="py-2 text-center text-xs text-slate-500">{{ t('chats.window.noSearchResults') }}</p>
        <div v-for="result in searchResults" :key="result.id" class="rounded-lg bg-slate-50 px-3 py-2 text-xs">
          <p class="font-semibold text-slate-700">{{ result.sender?.full_name }} · {{ formatChatDayLabel(result.created_at) }}</p>
          <p class="line-clamp-2 text-slate-600">{{ getMessagePreview(result) }}</p>
        </div>
        <Button v-if="hasMoreResults" type="button" variant="outline" size="sm" class="w-full" :disabled="isFetchingMoreResults" @click="fetchMoreResults()">
          {{ t('chats.index.loadMore') }}
        </Button>
      </div>
    </div>

    <div ref="scroller" class="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-4" @scroll.passive="handleScroll">
      <div v-if="isLoading" class="flex h-full items-center justify-center">
        <Loader2 class="w-6 h-6 animate-spin text-teal-internity" />
      </div>

      <template v-else>
        <div v-if="isFetchingNextPage" class="flex justify-center py-2">
          <Loader2 class="w-4 h-4 animate-spin text-slate-400" />
        </div>

        <div v-if="messages.length === 0" class="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
          <MessageSquareDashed class="w-10 h-10" />
          <p class="text-sm">{{ t('chats.window.empty') }}</p>
        </div>

        <template v-for="group in messageGroups" :key="group.label">
          <div class="flex justify-center">
            <Badge variant="secondary" class="px-3 py-1">{{ group.label }}</Badge>
          </div>
          <ChatMessageBubble
            v-for="message in group.items"
            :key="message.id"
            :message="message"
            :is-own="message.sender?.id === currentUserId"
            :is-room-admin="isRoomAdmin"
            :show-sender="isGroup"
            :show-status="!isGroup"
            :selecting="isSelecting"
            :selected="selectedIds.includes(message.id)"
            @toggle-select="toggleSelect"
            @edit="editingMessage = $event"
            @delete="handleDelete"
            @retry="handleRetry"
            @discard="handleDiscard"
          />
        </template>
      </template>
    </div>

    <div v-if="isSelecting" class="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-3 py-3">
      <p class="text-sm text-slate-600">
        {{ t('chats.window.selectedCount', { count: selectedIds.length }) }}
        <span v-if="selectedIds.length === 0" class="text-xs text-slate-400">{{ t('chats.window.selectHint') }}</span>
      </p>
      <div class="flex items-center gap-2">
        <Button type="button" variant="outline" @click="exitSelection">{{ t('common.actions.cancel') }}</Button>
        <Button type="button" variant="destructive" :disabled="selectedIds.length === 0 || isDeleting" @click="handleDeleteSelected">
          <Trash2 class="w-4 h-4" /> {{ t('common.actions.delete') }}
        </Button>
      </div>
    </div>
    <div v-else-if="isLeft && !editingMessage" class="border-t border-slate-200 bg-white p-4 text-center text-sm text-slate-500">
      {{ t('chats.window.left') }}
    </div>
    <ChatComposer
      v-else
      :disabled="isLoading"
      :is-saving="isSending || isUpdating"
      :editing="editingMessage"
      @send="handleSend"
      @save-edit="handleSaveEdit"
      @cancel-edit="editingMessage = null"
    />
  </div>
</template>
