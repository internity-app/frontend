<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { useI18n } from 'vue-i18n';
import { ArrowDown, Loader2, MessageSquareDashed } from '@lucide/vue';
import { useAuthStore } from '@/stores/auth';
import { useChatStore } from '@/stores/chat';
import { confirmThen } from '@/lib/confirm';
import { flattenChatMessages, formatChatDayLabel, resetChatRoomUnread } from '@/lib/chat';
import { Button } from '@/components/ui/button';
import BulkResultDialog from '@/components/ui/BulkResultDialog.vue';
import { useChatMessagesInfiniteQuery, useChatRoomDetailQuery } from '@/hooks/Chat/chat.queries';
import {
  useDeleteChatMessagesMutation,
  useDiscardFailedChatMessage,
  useSendChatMessageMutation,
  useUpdateChatMessageMutation,
} from '@/hooks/Chat/chat.mutations';
import type { ChatMessage, SendChatMessagePayload } from '@/types/Chat/chat';
import type { BulkResult } from '@/types/api';
import ChatComposer from './ChatComposer.vue';
import ChatEmptyState from './ChatEmptyState.vue';
import ChatMessageBubble from './ChatMessageBubble.vue';
import ChatMessageSearch from './ChatMessageSearch.vue';
import ChatSelectionBar from './ChatSelectionBar.vue';
import ChatWindowHeader from './ChatWindowHeader.vue';

const props = defineProps<{
  roomId: number;
}>();

const emit = defineEmits<{
  (e: 'back'): void;
  (e: 'open-info'): void;
}>();

const MAX_BULK_DELETE = 100;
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

const editingMessage = ref<ChatMessage | null>(null);
const isSearchOpen = ref(false);
const isSelecting = ref(false);
const selectedIds = ref<number[]>([]);
const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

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
  } else if (selectedIds.value.length < MAX_BULK_DELETE) {
    selectedIds.value = [...selectedIds.value, message.id];
  }
};

const handleDeleteSelected = () => {
  if (selectedIds.value.length === 0) return;
  confirmThen({
    title: t('chats.window.deleteTitle'),
    message: t('chats.window.deleteMany', { count: selectedIds.value.length }),
  }, () => deleteMessages({ roomId: props.roomId, messageIds: selectedIds.value }, {
    onSuccess: (res) => {
      exitSelection();
      if (res.data.skipped.length > 0) {
        bulkResult.value = res.data;
        showResult.value = true;
      }
    },
  }));
};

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

/** Pesan beruntun dari pengirim yang sama dirapatkan dan tidak mengulang nama pengirim. */
const isContinuation = (items: ChatMessage[], index: number): boolean => {
  const previous = items[index - 1];
  const current = items[index];
  if (!previous || previous.message_type === 'system' || current.message_type === 'system') return false;
  return !!previous.sender && previous.sender.id === current.sender?.id;
};

const scroller = ref<HTMLDivElement | null>(null);
const showScrollDown = ref(false);
let stickToBottom = true;
let previousScrollHeight = 0;

const isNearBottom = (): boolean => {
  const element = scroller.value;
  if (!element) return true;
  return element.scrollHeight - element.scrollTop - element.clientHeight < NEAR_BOTTOM_PX;
};

const scrollToBottom = (smooth = false) => {
  nextTick(() => {
    scroller.value?.scrollTo({ top: scroller.value.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  });
};

const jumpToLatest = () => {
  stickToBottom = true;
  scrollToBottom(true);
};

const handleScroll = () => {
  const element = scroller.value;
  if (!element) return;
  stickToBottom = isNearBottom();
  showScrollDown.value = !stickToBottom;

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
</script>

<template>
  <div class="flex h-full min-h-0 flex-col bg-slate-50">
    <ChatWindowHeader
      :room="room"
      :counterpart="counterpart"
      :search-open="isSearchOpen"
      @back="emit('back')"
      @open-info="emit('open-info')"
      @toggle-search="isSearchOpen = !isSearchOpen"
      @start-selection="startSelection"
    />

    <ChatMessageSearch v-if="isSearchOpen" :room-id="roomId" @close="isSearchOpen = false" />

    <div class="relative min-h-0 flex-1">
      <div ref="scroller" class="flex h-full flex-col overflow-y-auto px-3 py-4 md:px-6" @scroll.passive="handleScroll">
        <div v-if="isLoading" class="flex h-full items-center justify-center">
          <Loader2 class="size-6 animate-spin text-teal-internity" />
        </div>

        <template v-else>
          <div v-if="isFetchingNextPage" class="flex justify-center py-2">
            <Loader2 class="size-4 animate-spin text-slate-400" />
          </div>

          <ChatEmptyState v-if="messages.length === 0" :icon="MessageSquareDashed" :title="t('chats.window.emptyTitle')" :description="t('chats.window.empty')" />

          <template v-for="group in messageGroups" :key="group.label">
            <div class="sticky top-0 z-10 my-3 flex justify-center">
              <span class="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-500 shadow-sm">{{ group.label }}</span>
            </div>
            <ChatMessageBubble
              v-for="(message, index) in group.items"
              :key="message.id"
              :message="message"
              :is-own="message.sender?.id === currentUserId"
              :is-room-admin="isRoomAdmin"
              :show-sender="isGroup"
              :show-status="!isGroup"
              :continuation="isContinuation(group.items, index)"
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

      <Transition
        enter-active-class="transition duration-200 motion-reduce:transition-none"
        enter-from-class="translate-y-2 opacity-0"
        leave-active-class="transition duration-150 motion-reduce:transition-none"
        leave-to-class="translate-y-2 opacity-0"
      >
        <Button
          v-if="showScrollDown"
          type="button"
          variant="outline"
          size="icon-lg"
          class="absolute bottom-4 right-4 rounded-full shadow-md"
          :title="t('chats.window.scrollToBottom')"
          @click="jumpToLatest"
        >
          <ArrowDown />
        </Button>
      </Transition>
    </div>

    <ChatSelectionBar v-if="isSelecting" :count="selectedIds.length" :is-deleting="isDeleting" @cancel="exitSelection" @delete="handleDeleteSelected" />
    <p v-else-if="isLeft && !editingMessage" class="border-t border-slate-200 bg-white p-4 text-center text-sm text-slate-500">
      {{ t('chats.window.left') }}
    </p>
    <ChatComposer
      v-else
      :disabled="isLoading"
      :is-saving="isSending || isUpdating"
      :editing="editingMessage"
      @send="handleSend"
      @save-edit="handleSaveEdit"
      @cancel-edit="editingMessage = null"
    />

    <BulkResultDialog
      v-model:open="showResult"
      :title="t('chats.window.deleteResultTitle')"
      :result="bulkResult"
    />
  </div>
</template>
