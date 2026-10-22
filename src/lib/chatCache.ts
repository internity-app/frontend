import type { InfiniteData, QueryClient } from '@tanstack/vue-query';
import { CHAT_QUERY_KEYS } from '@/constants/chatQueryKeys';
import type { ApiPaginationResponse, ApiResponse } from '@/types/api';
import type { ChatMessage, ChatMessagesPage, ChatRoom, ChatRoomDetail } from '@/types/Chat/chat';

type MessagesData = InfiniteData<ApiResponse<ChatMessagesPage>, unknown>;
type RoomsData = InfiniteData<ApiResponse<ApiPaginationResponse<ChatRoom>>, unknown>;

const mapMessages = (
  queryClient: QueryClient,
  roomId: number,
  mapper: (items: ChatMessage[], pageIndex: number) => ChatMessage[]
) => {
  queryClient.setQueryData<MessagesData>(CHAT_QUERY_KEYS.messages(roomId), (data) => {
    if (!data) return data;
    return {
      ...data,
      pages: data.pages.map((page, pageIndex) => ({
        ...page,
        data: { ...page.data, items: mapper(page.data.items, pageIndex) },
      })),
    };
  });
};

export const upsertChatMessage = (queryClient: QueryClient, message: ChatMessage) => {
  const exists = queryClient
    .getQueryData<MessagesData>(CHAT_QUERY_KEYS.messages(message.room_id))
    ?.pages.some((page) => page.data.items.some((item) => item.id === message.id));

  if (exists) {
    mapMessages(queryClient, message.room_id, (items) => items.map((item) => (item.id === message.id ? message : item)));
    return;
  }

  mapMessages(queryClient, message.room_id, (items, pageIndex) => (pageIndex === 0 ? [message, ...items] : items));
};

export const replaceChatMessage = (queryClient: QueryClient, roomId: number, tempId: number, message: ChatMessage) => {
  mapMessages(queryClient, roomId, (items) => {
    const withoutDuplicate = items.filter((item) => item.id !== message.id || item.id === tempId);
    return withoutDuplicate.map((item) => (item.id === tempId ? message : item));
  });
};

export const markChatMessageFailed = (queryClient: QueryClient, roomId: number, tempId: number) => {
  mapMessages(queryClient, roomId, (items) =>
    items.map((item) => (item.id === tempId ? { ...item, isPending: false, isFailed: true } : item))
  );
};

export const removeChatMessage = (queryClient: QueryClient, roomId: number, messageId: number) => {
  mapMessages(queryClient, roomId, (items) => items.filter((item) => item.id !== messageId));
};

export const markChatMessagesDeleted = (queryClient: QueryClient, roomId: number, messageIds: number[]) => {
  mapMessages(queryClient, roomId, (items) =>
    items.map((item) =>
      messageIds.includes(item.id) ? { ...item, is_deleted: true, message: null, attachment: null, metadata: null } : item
    )
  );
};

export const applyChatRead = (queryClient: QueryClient, roomId: number, readerId: number, lastReadMessageId: number | null, readAt: string) => {
  if (lastReadMessageId === null) return;
  mapMessages(queryClient, roomId, (items) =>
    items.map((item) =>
      item.id > 0 && item.id <= lastReadMessageId && item.sender?.id !== readerId && item.status !== 'read'
        ? { ...item, status: 'read', read_at: readAt }
        : item
    )
  );
};

export const applyChatDelivered = (queryClient: QueryClient, roomId: number, messageIds: number[], deliveredAt: string) => {
  mapMessages(queryClient, roomId, (items) =>
    items.map((item) =>
      messageIds.includes(item.id) && item.status === 'sent' ? { ...item, status: 'delivered', delivered_at: deliveredAt } : item
    )
  );
};

const findRoomInCaches = (queryClient: QueryClient, roomId: number): boolean =>
  queryClient
    .getQueriesData<RoomsData>({ queryKey: CHAT_QUERY_KEYS.rooms })
    .some(([, data]) => data?.pages.some((page) => page.data.data.some((room) => room.id === roomId)));

export const patchChatRooms = (queryClient: QueryClient, roomId: number, patcher: (room: ChatRoom) => ChatRoom, moveToTop = false) => {
  queryClient.setQueriesData<RoomsData>({ queryKey: CHAT_QUERY_KEYS.rooms }, (data) => {
    if (!data) return data;

    let target: ChatRoom | null = null;
    const pages = data.pages.map((page) => ({
      ...page,
      data: {
        ...page.data,
        data: page.data.data.flatMap((room) => {
          if (room.id !== roomId) return [room];
          target = patcher(room);
          return moveToTop ? [] : [target];
        }),
      },
    }));

    if (!target || !moveToTop) return { ...data, pages };

    const pinnedCount = pages[0].data.data.filter((room) => room.is_pinned).length;
    const insertAt = (target as ChatRoom).is_pinned ? 0 : pinnedCount;
    pages[0] = {
      ...pages[0],
      data: {
        ...pages[0].data,
        data: [...pages[0].data.data.slice(0, insertAt), target as ChatRoom, ...pages[0].data.data.slice(insertAt)],
      },
    };
    return { ...data, pages };
  });
};

export const applyChatReadToRooms = (queryClient: QueryClient, roomId: number, readerId: number, lastReadMessageId: number | null, readAt: string) => {
  if (lastReadMessageId === null) return;
  patchChatRooms(queryClient, roomId, (room) => {
    const last = room.last_message;
    if (!last || last.id > lastReadMessageId || last.sender_id === readerId || last.status === 'read') return room;
    return { ...room, last_message: { ...last, status: 'read', read_at: readAt, is_read: true } };
  });
};

export const applyChatDeliveredToRooms = (queryClient: QueryClient, roomId: number, messageIds: number[], deliveredAt: string) => {
  patchChatRooms(queryClient, roomId, (room) => {
    const last = room.last_message;
    if (!last || last.status !== 'sent' || !messageIds.includes(last.id)) return room;
    return { ...room, last_message: { ...last, status: 'delivered', delivered_at: deliveredAt } };
  });
};

/**
 * Menandai user online di cache daftar ruang dan detail ruang. Dipakai saat ada event dari user tersebut,
 * karena event itu membuktikan ia sedang aktif.
 */
export const markChatUserOnline = (queryClient: QueryClient, userId: number) => {
  const lastSeen = Math.floor(Date.now() / 1000);

  queryClient.setQueriesData<RoomsData>({ queryKey: CHAT_QUERY_KEYS.rooms }, (data) => {
    if (!data) return data;
    return {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        data: {
          ...page.data,
          data: page.data.data.map((room) =>
            room.counterpart?.id === userId ? { ...room, counterpart: { ...room.counterpart, is_online: true, last_seen: lastSeen } } : room
          ),
        },
      })),
    };
  });

  queryClient.setQueriesData<ApiResponse<ChatRoomDetail>>({ queryKey: ['chat', 'room-detail'] }, (data) => {
    if (!data?.data) return data;
    return {
      ...data,
      data: {
        ...data.data,
        members: data.data.members.map((member) => (member.id === userId ? { ...member, is_online: true, last_seen: lastSeen } : member)),
      },
    };
  });
};

export const applyIncomingMessageToRooms = (queryClient: QueryClient, message: ChatMessage, isOwn: boolean, shouldIncrementUnread: boolean) => {
  if (!findRoomInCaches(queryClient, message.room_id)) {
    queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
    return;
  }

  patchChatRooms(
    queryClient,
    message.room_id,
    (room) => ({
      ...room,
      unread_count: !isOwn && shouldIncrementUnread && message.message_type !== 'system' ? room.unread_count + 1 : room.unread_count,
      last_message: {
        id: message.id,
        sender_id: message.sender?.id ?? null,
        sender_name: message.sender?.full_name ?? null,
        message: message.message,
        message_type: message.message_type,
        attachment: message.attachment,
        status: message.status,
        delivered_at: message.delivered_at,
        read_at: message.read_at,
        is_read: message.read_at !== null,
        is_deleted: message.is_deleted,
        created_at: message.created_at,
      },
    }),
    true
  );
};

export const resetChatRoomUnread = (queryClient: QueryClient, roomId: number) => {
  patchChatRooms(queryClient, roomId, (room) => ({ ...room, unread_count: 0 }));
};

export const flattenChatRooms = (data: RoomsData | undefined): ChatRoom[] => data?.pages.flatMap((page) => page.data.data) ?? [];

export const flattenChatMessages = (data: MessagesData | undefined): ChatMessage[] => {
  if (!data) return [];
  return [...data.pages].reverse().flatMap((page) => [...page.data.items].reverse());
};
