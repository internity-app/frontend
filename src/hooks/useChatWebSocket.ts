import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getEcho } from "@/lib/echo";
import { getAccessToken } from "@/lib/authToken";
import { useChatStore } from "@/stores/useChatStore";
import { queryKeys } from "@/constants/queryKeys";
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
      
      channel.listen(".App.Events.MessageSent", (e: { message?: ChatMessage } | ChatMessage) => {
        let newMsg: ChatMessage | null = null;
        if ("id" in e && typeof e.id === "number") {
          newMsg = e as ChatMessage;
        } else if ("message" in e && typeof e.message === "object" && e.message !== null) {
          newMsg = e.message as ChatMessage;
        }
        if (!newMsg || !newMsg.id) return;
        
        queryClient.setQueryData<ChatMessage[]>(
          queryKeys.chatMessages(room.id, { per_page: 100 }), 
          (oldData) => {
            if (!oldData) return [newMsg!];
            if (oldData.some(m => m.id === newMsg!.id)) return oldData;
            return [newMsg!, ...oldData];
          }
        );
        
        queryClient.setQueryData<ChatRoom[]>(
          queryKeys.chats({ per_page: 50 }),
          (oldRooms) => {
            if (!oldRooms) return oldRooms;
            
            const roomIndex = oldRooms.findIndex(r => r.id === room.id);
            if (roomIndex === -1) return oldRooms;
            
            const updatedRoom = { 
              ...oldRooms[roomIndex], 
              last_message: newMsg ? { id: newMsg.id, sender_id: newMsg.sender?.id, sender_name: newMsg.sender?.full_name, message: newMsg.message, attachment: newMsg.attachment, created_at: newMsg.created_at } : null,
              updated_at: newMsg.created_at || new Date().toISOString()
            };
            
            const newRooms = [...oldRooms];
            newRooms.splice(roomIndex, 1);
            newRooms.unshift(updatedRoom);
            
            return newRooms;
          }
        );
      });

      channel.listen(".App.Events.MessagesBatchDeleted", (e: { message_ids: number[] }) => {
        const deletedIds: number[] = e.message_ids || [];
        if (deletedIds.length === 0) return;
        
        queryClient.setQueryData<ChatMessage[]>(
          queryKeys.chatMessages(room.id, { per_page: 100 }), 
          (oldData) => {
            if (!oldData) return oldData;
            return oldData.filter(m => !deletedIds.includes(m.id));
          }
        );
        
        queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      });

      return { name: channelName, channel };
    });

    return () => {
      subscriptions.forEach(({ name }) => {
        if (echo) echo.leave(name);
      });
    };
  }, [rooms, queryClient]);
}
