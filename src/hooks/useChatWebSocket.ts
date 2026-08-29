import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getEcho } from "@/lib/echo";
import { getAccessToken } from "@/lib/authToken";
import { useChatStore } from "@/stores/useChatStore";
import { ChatRoom, ChatMessage } from "@/types";

export function useChatWebSocket(rooms: ChatRoom[]) {
  const queryClient = useQueryClient();
  const setIsWsActive = useChatStore((state) => state.setIsWsActive);

  useEffect(() => {
    const token = getAccessToken();
    const echo = getEcho(token);

    if (echo?.connector?.pusher) {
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
    } else {
      setIsWsActive(false);
    }
  }, [setIsWsActive]);

  useEffect(() => {
    const token = getAccessToken();
    const echo = getEcho(token);
    if (!echo || rooms.length === 0) return;

    const subscriptions = rooms.map((room) => {
      const channelName = `chat.room.${room.id}`;
      const channel = echo.private(channelName);

      const handleNewMessage = (e: { message?: ChatMessage } | ChatMessage) => {
        let newMsg: ChatMessage | null = null;
        if ("id" in e && typeof e.id === "number") {
          newMsg = e as ChatMessage;
        } else if ("message" in e && typeof e.message === "object" && e.message !== null) {
          newMsg = e.message as ChatMessage;
        }
        if (!newMsg || !newMsg.id) return;

        // Update all query cache entries matching ["chat-messages", room.id]
        queryClient.setQueriesData<ChatMessage[]>(
          { queryKey: ["chat-messages", room.id] },
          (oldData) => {
            if (!oldData) return [newMsg!];
            if (oldData.some((m) => m.id === newMsg!.id)) return oldData;
            return [newMsg!, ...oldData];
          }
        );

        // Update all query cache entries matching ["chats"]
        queryClient.setQueriesData<ChatRoom[]>(
          { queryKey: ["chats"] },
          (oldRooms) => {
            if (!oldRooms) return oldRooms;

            const roomIndex = oldRooms.findIndex((r) => r.id === room.id);
            if (roomIndex === -1) return oldRooms;

            const updatedRoom: ChatRoom = {
              ...oldRooms[roomIndex],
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

        // Also invalidate chats query to ensure total freshness
        queryClient.invalidateQueries({ queryKey: ["chats"] });
      };

      const handleBatchDeleted = (e: { message_ids: number[] }) => {
        const deletedIds: number[] = e.message_ids || [];
        if (deletedIds.length === 0) return;

        queryClient.setQueriesData<ChatMessage[]>(
          { queryKey: ["chat-messages", room.id] },
          (oldData) => {
            if (!oldData) return oldData;
            return oldData.filter((m) => !deletedIds.includes(m.id));
          }
        );

        queryClient.invalidateQueries({ queryKey: ["chats"] });
      };

      channel.listen(".App.Events.MessageSent", handleNewMessage);
      channel.listen("MessageSent", handleNewMessage);
      channel.listen(".App.Events.MessagesBatchDeleted", handleBatchDeleted);
      channel.listen("MessagesBatchDeleted", handleBatchDeleted);

      return { name: channelName, channel };
    });

    return () => {
      subscriptions.forEach(({ name }) => {
        if (echo) echo.leave(name);
      });
    };
  }, [rooms, queryClient]);
}
