import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { useAuthStore } from '@/stores/auth';
import { useChatStore } from '@/stores/chat';
import { connectEcho, disconnectEcho, getEcho } from '@/lib/echo';
import { i18n } from '@/plugins/i18n';
import { CHAT_QUERY_KEYS } from '@/constants/chatQueryKeys';
import {
  applyChatDelivered,
  applyChatDeliveredToRooms,
  applyChatRead,
  applyChatReadToRooms,
  applyIncomingMessageToRooms,
  flattenChatRooms,
  markChatMessagesDeleted,
  markChatUserOnline,
  upsertChatMessage,
} from '@/lib/chatCache';
import { useChatRoomsInfiniteQuery } from '@/hooks/Chat/chat.queries';
import {
  useChatHeartbeatMutation,
  useMarkChatDeliveredMutation,
  useMarkChatReadMutation,
} from '@/hooks/Chat/chat.mutations';
import router from '@/router';
import { CHAT_HEARTBEAT_INTERVAL_MS } from '@/types/Chat/chat';
import type {
  ChatMessage,
  MessageDeliveredEvent,
  MessageReadEvent,
  MessagesBatchDeletedEvent,
  RoomUpdatedEvent,
} from '@/types/Chat/chat';

const ROOMS_REFRESH_INTERVAL_MS = 15000;
/** Status online/offline tidak punya event realtime yang bisa dipakai, jadi ruang yang sedang dibuka diperiksa lebih sering. */
const ACTIVE_ROOM_REFRESH_INTERVAL_MS = 10000;
const MAX_INITIAL_DELIVERY_SYNC = 20;

export const useChatRealtime = () => {
  const queryClient = useQueryClient();
  const authStore = useAuthStore();
  const chatStore = useChatStore();

  const userId = computed(() => authStore.user?.id ?? null);
  const isEnabled = computed(() => !!authStore.user);

  const baseFilters = ref({ filter: 'all' as const });
  const { data: roomsData } = useChatRoomsInfiniteQuery(baseFilters, isEnabled);
  const rooms = computed(() => flattenChatRooms(roomsData.value));
  const roomIds = computed(() => rooms.value.map((room) => room.id));

  const { mutate: markRead } = useMarkChatReadMutation();
  const { mutate: markDelivered } = useMarkChatDeliveredMutation();
  const { mutate: sendHeartbeat } = useChatHeartbeatMutation();

  const subscribedRoomIds = new Set<number>();
  const deliverySynced = new Set<number>();
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let refreshTimer: ReturnType<typeof setInterval> | null = null;
  let activeRoomTimer: ReturnType<typeof setInterval> | null = null;
  let wasDisconnected = false;
  let started = false;

  const isRoomActiveAndVisible = (roomId: number) =>
    chatStore.activeRoomId === roomId && document.visibilityState === 'visible';

  const handleMessageSent = (message: ChatMessage) => {
    if (!message?.id) return;
    const isOwn = message.sender?.id === userId.value;
    const isActive = isRoomActiveAndVisible(message.room_id);

    upsertChatMessage(queryClient, message);
    applyIncomingMessageToRooms(queryClient, message, isOwn, !isActive);

    if (isOwn || message.message_type === 'system') return;
    if (message.sender?.id) markChatUserOnline(queryClient, message.sender.id);
    if (isActive) {
      markRead(message.room_id);
    } else {
      markDelivered(message.room_id);
    }
  };

  const handleMessageRead = (event: MessageReadEvent) => {
    applyChatRead(queryClient, event.room_id, event.user_id, event.last_read_message_id, event.read_at);
    applyChatReadToRooms(queryClient, event.room_id, event.user_id, event.last_read_message_id, event.read_at);
    if (event.user_id !== userId.value) markChatUserOnline(queryClient, event.user_id);
  };

  const handleMessageDelivered = (event: MessageDeliveredEvent) => {
    applyChatDelivered(queryClient, event.room_id, event.message_ids, event.delivered_at);
    applyChatDeliveredToRooms(queryClient, event.room_id, event.message_ids, event.delivered_at);
    if (event.user_id !== userId.value) markChatUserOnline(queryClient, event.user_id);
  };

  const handleMessagesDeleted = (event: MessagesBatchDeletedEvent) => {
    markChatMessagesDeleted(queryClient, event.room_id, event.deleted_message_ids);
    queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
  };

  const isRemovedFromRoom = (event: RoomUpdatedEvent): boolean => {
    if (event.action === 'disbanded') return true;
    if (event.action === 'member_kicked') return Number(event.data.kicked_member_id) === userId.value;
    if (event.action === 'member_left') return Number(event.data.left_member_id) === userId.value;
    return false;
  };

  const handleRoomUpdated = (event: RoomUpdatedEvent) => {
    queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
    queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.roomDetail(event.room_id) });

    if (isRemovedFromRoom(event) && chatStore.activeRoomId === event.room_id) {
      chatStore.setActiveRoom(null);
      router.replace({ name: 'general.chats' });
    }
  };

  const subscribeRoom = (roomId: number) => {
    const echo = getEcho();
    if (!echo || subscribedRoomIds.has(roomId)) return;

    echo
      .private(`chat.room.${roomId}`)
      .listen('.MessageSent', handleMessageSent)
      .listen('.MessageRead', handleMessageRead)
      .listen('.MessageDelivered', handleMessageDelivered)
      .listen('.MessagesBatchDeleted', handleMessagesDeleted)
      .listen('.RoomUpdated', handleRoomUpdated);

    subscribedRoomIds.add(roomId);
  };

  const unsubscribeRoom = (roomId: number) => {
    getEcho()?.leave(`chat.room.${roomId}`);
    subscribedRoomIds.delete(roomId);
  };

  const syncSubscriptions = (ids: number[]) => {
    const wanted = new Set(ids);
    ids.forEach(subscribeRoom);
    [...subscribedRoomIds].filter((id) => !wanted.has(id)).forEach(unsubscribeRoom);
  };

  const syncInitialDelivery = () => {
    rooms.value
      .filter((room) => room.unread_count > 0 && !deliverySynced.has(room.id))
      .slice(0, MAX_INITIAL_DELIVERY_SYNC)
      .forEach((room) => {
        deliverySynced.add(room.id);
        markDelivered(room.id);
      });
  };

  const resync = () => {
    queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
    if (chatStore.activeRoomId) {
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.messages(chatStore.activeRoomId) });
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.roomDetail(chatStore.activeRoomId) });
    }
  };

  const bindConnectionState = () => {
    const connection = getEcho()?.connector.pusher.connection;
    if (!connection) return;

    chatStore.setConnected(connection.state === 'connected');
    chatStore.setConnectionState(connection.state);

    connection.bind('error', (event: { error?: { data?: { code?: number; message?: string } } }) => {
      const data = event.error?.data;
      chatStore.setConnectionError(data ? `${data.code ?? ''} ${data.message ?? ''}`.trim() : i18n.global.t('chat.connectionFailed'));
    });

    connection.bind('state_change', ({ current }: { current: string }) => {
      const connected = current === 'connected';
      chatStore.setConnected(connected);
      chatStore.setConnectionState(current);
      if (connected && wasDisconnected) {
        wasDisconnected = false;
        resync();
      } else if (!connected && current !== 'connecting') {
        wasDisconnected = true;
      }
    });
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState !== 'visible') return;
    sendHeartbeat();
    if (chatStore.activeRoomId) markRead(chatStore.activeRoomId);
  };

  const start = () => {
    if (started) return;
    started = true;

    connectEcho();
    bindConnectionState();

    sendHeartbeat();
    heartbeatTimer = setInterval(() => sendHeartbeat(), CHAT_HEARTBEAT_INTERVAL_MS);
    refreshTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
      }
    }, ROOMS_REFRESH_INTERVAL_MS);
    activeRoomTimer = setInterval(() => {
      if (document.visibilityState === 'visible' && chatStore.activeRoomId) {
        queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.roomDetail(chatStore.activeRoomId) });
      }
    }, ACTIVE_ROOM_REFRESH_INTERVAL_MS);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    syncSubscriptions(roomIds.value);
  };

  const stop = () => {
    if (!started) return;
    started = false;

    if (heartbeatTimer) clearInterval(heartbeatTimer);
    if (refreshTimer) clearInterval(refreshTimer);
    if (activeRoomTimer) clearInterval(activeRoomTimer);
    heartbeatTimer = null;
    refreshTimer = null;
    activeRoomTimer = null;
    document.removeEventListener('visibilitychange', handleVisibilityChange);

    subscribedRoomIds.clear();
    deliverySynced.clear();
    wasDisconnected = false;
    disconnectEcho();
    chatStore.reset();
    queryClient.removeQueries({ queryKey: CHAT_QUERY_KEYS.all });
  };

  watch(
    isEnabled,
    (enabled) => {
      if (enabled) start();
      else stop();
    },
    { immediate: true }
  );

  watch(roomIds, (ids) => {
    if (!started) return;
    syncSubscriptions(ids);
    syncInitialDelivery();
  });

  onBeforeUnmount(stop);

  const unreadTotal = computed(() => rooms.value.reduce((total, room) => total + (room.is_muted ? 0 : room.unread_count), 0));

  return { rooms, unreadTotal };
};
