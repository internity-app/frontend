import { useEffect, useState, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getEcho } from "@/lib/echo";
import { useChatStore } from "@/stores/useChatStore";
import { queryKeys } from "@/constants/queryKeys";
import { chatService } from "@/services/global/chatService";
import {
  ChatRoom,
  ChatMessage,
  MessagesBatchDeletedEvent,
  MessageReadEvent,
  User,
} from "@/types";

interface TypingEventData {
  userId: number;
  userName: string;
}

export function useChatRealtime(
  rooms: ChatRoom[],
  activeRoomId: number | null,
  currentUser: User | null
) {
  const queryClient = useQueryClient();
  const setIsWsActive = useChatStore((state) => state.setIsWsActive);
  const [typingUsers, setTypingUsers] = useState<Record<number, string>>({});
  const [onlineUserIds, setOnlineUserIds] = useState<Set<number>>(new Set());
  const typingTimeoutRef = useRef<Record<number, NodeJS.Timeout>>({});

  // 1. Monitor Pusher connection state
  useEffect(() => {
    const echo = getEcho();
    if (!echo || !echo.connector || !echo.connector.pusher) {
      setIsWsActive(false);
      return;
    }

    const pusher = echo.connector.pusher;
    setIsWsActive(pusher.connection.state === "connected");

    const handleConnected = () => setIsWsActive(true);
    const handleDisconnected = () => setIsWsActive(false);

    pusher.connection.bind("connected", handleConnected);
    pusher.connection.bind("disconnected", handleDisconnected);
    pusher.connection.bind("unavailable", handleDisconnected);
    pusher.connection.bind("failed", handleDisconnected);

    return () => {
      pusher.connection.unbind("connected", handleConnected);
      pusher.connection.unbind("disconnected", handleDisconnected);
      pusher.connection.unbind("unavailable", handleDisconnected);
      pusher.connection.unbind("failed", handleDisconnected);
    };
  }, [setIsWsActive]);

  // 2. Heartbeat interval (30 seconds)
  useEffect(() => {
    if (!currentUser) return;

    // Initial heartbeat
    chatService.sendHeartbeat().catch(() => {});

    const interval = setInterval(() => {
      chatService.sendHeartbeat().catch(() => {});
    }, 30000);

    return () => clearInterval(interval);
  }, [currentUser]);

  // 3. Subscribe to Presence Channel 'chat.online'
  useEffect(() => {
    const echo = getEcho();
    if (!echo || !currentUser) return;

    try {
      const presenceChannel = echo.join("chat.online");

      presenceChannel
        .here((users: Array<{ id: number; full_name?: string }>) => {
          const ids = new Set<number>(users.map((u) => u.id));
          setOnlineUserIds(ids);
        })
        .joining((user: { id: number; full_name?: string }) => {
          setOnlineUserIds((prev) => new Set([...prev, user.id]));
        })
        .leaving((user: { id: number; full_name?: string }) => {
          setOnlineUserIds((prev) => {
            const next = new Set(prev);
            next.delete(user.id);
            return next;
          });
        });

      return () => {
        if (echo) echo.leave("chat.online");
      };
    } catch {
      // Graceful fallback if presence channels are not supported
    }
  }, [currentUser]);

  // 4. Subscribe to rooms for MessageSent, MessagesBatchDeleted, MessageRead, RoomUpdated
  useEffect(() => {
    const echo = getEcho();
    if (!echo || rooms.length === 0) return;

    const subscriptions = rooms.map((room) => {
      const channelName = `chat.room.${room.id}`;
      const channel = echo.private(channelName);

      const handleNewMessage = (payload: { message?: ChatMessage } | ChatMessage) => {
        let newMsg: ChatMessage | null = null;
        if ("id" in payload && typeof payload.id === "number") {
          newMsg = payload as ChatMessage;
        } else if ("message" in payload && typeof payload.message === "object" && payload.message !== null) {
          newMsg = payload.message as ChatMessage;
        }

        if (!newMsg || !newMsg.id) return;

        // Update messages query cache
        queryClient.setQueriesData<ChatMessage[]>(
          {
            predicate: (query) => {
              const key = query.queryKey;
              return (
                Array.isArray(key) &&
                key[0] === "chat-messages" &&
                Number(key[1]) === room.id
              );
            },
          },
          (oldData) => {
            if (!oldData) return [newMsg!];
            if (oldData.some((m) => m.id === newMsg!.id)) {
              return oldData.map((m) => (m.id === newMsg!.id ? newMsg! : m));
            }
            return [newMsg!, ...oldData];
          }
        );

        // Update rooms query cache
        queryClient.setQueriesData<ChatRoom[]>(
          {
            predicate: (query) => {
              const key = query.queryKey;
              return Array.isArray(key) && key[0] === "chats";
            },
          },
          (oldRooms) => {
            if (!oldRooms) return oldRooms;

            const roomIndex = oldRooms.findIndex((r) => r.id === room.id);
            if (roomIndex === -1) return oldRooms;

            const updatedRoom: ChatRoom = {
              ...oldRooms[roomIndex],
              unread_count:
                newMsg?.sender?.id !== currentUser?.id
                  ? (oldRooms[roomIndex].unread_count || 0) + 1
                  : oldRooms[roomIndex].unread_count,
              last_message: newMsg
                ? {
                    id: newMsg.id,
                    sender_id: newMsg.sender?.id,
                    sender_name: newMsg.sender?.full_name,
                    message: newMsg.message,
                    attachment: newMsg.attachment,
                    created_at: newMsg.created_at,
                  }
                : null,
            };

            const newRooms = [...oldRooms];
            newRooms.splice(roomIndex, 1);
            newRooms.unshift(updatedRoom);
            return newRooms;
          }
        );

        queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      };

      const handleBatchDeleted = (payload: MessagesBatchDeletedEvent | { message_ids: number[] }) => {
        const deletedIds =
          "deleted_message_ids" in payload
            ? payload.deleted_message_ids
            : payload.message_ids || [];

        if (!deletedIds || deletedIds.length === 0) return;

        queryClient.setQueriesData<ChatMessage[]>(
          {
            predicate: (query) => {
              const key = query.queryKey;
              return (
                Array.isArray(key) &&
                key[0] === "chat-messages" &&
                Number(key[1]) === room.id
              );
            },
          },
          (oldData) => {
            if (!oldData) return oldData;
            return oldData.filter((m) => !deletedIds.includes(m.id));
          }
        );

        queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      };

      const handleMessageRead = (
        payload: MessageReadEvent | { message_ids?: number[]; read_at?: string }
      ) => {
        const messageIds = "message_ids" in payload ? payload.message_ids || [] : [];
        const lastReadMessageId = "last_read_message_id" in payload
          ? payload.last_read_message_id
          : null;
        const readAt = payload.read_at || new Date().toISOString();

        if (messageIds.length === 0 && lastReadMessageId === null) return;

        queryClient.setQueriesData<ChatMessage[]>(
          {
            predicate: (query) => {
              const key = query.queryKey;
              return (
                Array.isArray(key) &&
                key[0] === "chat-messages" &&
                Number(key[1]) === room.id
              );
            },
          },
          (oldData) => {
            if (!oldData) return oldData;
            return oldData.map((m) => {
              const isRead = lastReadMessageId !== null
                ? m.id <= lastReadMessageId
                : messageIds.includes(m.id);

              return isRead ? { ...m, read_at: readAt } : m;
            });
          }
        );

        queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      };

      const handleRoomUpdated = () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.chatRoomDetail(room.id) });
        queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
        queryClient.invalidateQueries({ queryKey: queryKeys.chatRooms() });
      };

      channel.listen(".App.Events.MessageSent", handleNewMessage);
      channel.listen("MessageSent", handleNewMessage);
      channel.listen(".MessageSent", handleNewMessage);

      channel.listen(".App.Events.MessagesBatchDeleted", handleBatchDeleted);
      channel.listen("MessagesBatchDeleted", handleBatchDeleted);
      channel.listen(".MessagesBatchDeleted", handleBatchDeleted);

      channel.listen(".App.Events.MessageRead", handleMessageRead);
      channel.listen("MessageRead", handleMessageRead);
      channel.listen(".MessageRead", handleMessageRead);

      channel.listen(".App.Events.RoomUpdated", handleRoomUpdated);
      channel.listen("RoomUpdated", handleRoomUpdated);
      channel.listen(".RoomUpdated", handleRoomUpdated);

      return { name: channelName, channel };
    });

    return () => {
      subscriptions.forEach(({ name }) => {
        if (echo) echo.leave(name);
      });
    };
  }, [rooms, queryClient, currentUser?.id]);

  // 5. Typing indicator for active room
  useEffect(() => {
    if (!activeRoomId) return;

    const echo = getEcho();
    if (!echo) return;

    const channelName = `chat.room.${activeRoomId}`;
    const channel = echo.private(channelName);

    const handleTypingWhisper = (data: TypingEventData) => {
      if (!data || data.userId === currentUser?.id) return;

      setTypingUsers((prev) => ({
        ...prev,
        [data.userId]: data.userName || "Seseorang",
      }));

      // Clear after 3 seconds of inactivity
      if (typingTimeoutRef.current[data.userId]) {
        clearTimeout(typingTimeoutRef.current[data.userId]);
      }

      typingTimeoutRef.current[data.userId] = setTimeout(() => {
        setTypingUsers((prev) => {
          const next = { ...prev };
          delete next[data.userId];
          return next;
        });
      }, 3000);
    };

    channel.listenForWhisper("typing", handleTypingWhisper);

    return () => {
      Object.values(typingTimeoutRef.current).forEach(clearTimeout);
      typingTimeoutRef.current = {};
      setTypingUsers({});
      channel.stopListeningForWhisper("typing", handleTypingWhisper);
    };
  }, [activeRoomId, currentUser?.id]);

  // Send typing whisper to current active room
  const sendTypingWhisper = useCallback(() => {
    if (!activeRoomId || !currentUser) return;
    const echo = getEcho();
    if (!echo) return;

    const channelName = `chat.room.${activeRoomId}`;
    echo.private(channelName).whisper("typing", {
      userId: currentUser.id,
      userName: currentUser.full_name || currentUser.username || "User",
    });
  }, [activeRoomId, currentUser]);

  const isUserOnline = useCallback(
    (userId?: number | null) => {
      if (!userId) return false;
      return onlineUserIds.has(userId);
    },
    [onlineUserIds]
  );

  const typingUserNames = activeRoomId ? Object.values(typingUsers) : [];

  return {
    sendTypingWhisper,
    typingUserNames,
    onlineUserIds,
    isUserOnline,
  };
}
