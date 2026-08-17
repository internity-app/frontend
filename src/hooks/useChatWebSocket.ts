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

  // Setup connection state listeners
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

  // Setup room subscriptions
  useEffect(() => {
    const token = getAccessToken();
    const echo = getEcho(token);
    if (!echo || rooms.length === 0) return;

    const subscriptions = rooms.map((room) => {
      const channelName = `chat.room.${room.id}`;
      const channel = echo.private(channelName);
      
      // Handle new message
      channel.listen(".App.Events.MessageSent", (e: unknown) => {
        const payload = e as Record<string, unknown>;
        const newMsg: ChatMessage = (payload.message && typeof payload.message === "object") ? payload.message as ChatMessage : payload as unknown as ChatMessage;
        if (!newMsg || !newMsg.id) return;
        
        // Optimistic insert into messages cache
        queryClient.setQueryData<ChatMessage[]>(
          queryKeys.chatMessages(room.id, { per_page: 100 }), 
          (oldData) => {
            if (!oldData) return [newMsg];
            // Check if already exists to prevent duplicate on broadcast loopback
            if (oldData.some(m => m.id === newMsg.id)) return oldData;
            // newMsg is added at the top (since it's latest)
            return [newMsg, ...oldData];
          }
        );
        
        // Optimistic update of room list
        queryClient.setQueryData<ChatRoom[]>(
          queryKeys.chats({ per_page: 50 }),
          (oldRooms) => {
            if (!oldRooms) return oldRooms;
            
            const roomIndex = oldRooms.findIndex(r => r.id === room.id);
            if (roomIndex === -1) return oldRooms;
            
            const updatedRoom = { 
              ...oldRooms[roomIndex], 
              last_message: newMsg,
              updated_at: newMsg.created_at || new Date().toISOString()
            };
            
            const newRooms = [...oldRooms];
            newRooms.splice(roomIndex, 1);
            newRooms.unshift(updatedRoom);
            
            return newRooms;
          }
        );
      });

      // Handle batch delete
      channel.listen(".App.Events.MessagesBatchDeleted", (e: unknown) => {
        const payload = e as { message_ids: number[] };
        const deletedIds: number[] = payload.message_ids || [];
        if (deletedIds.length === 0) return;
        
        // Remove from messages cache
        queryClient.setQueryData<ChatMessage[]>(
          queryKeys.chatMessages(room.id, { per_page: 100 }), 
          (oldData) => {
            if (!oldData) return oldData;
            return oldData.filter(m => !deletedIds.includes(m.id));
          }
        );
        
        // Let React Query refetch room list to get the accurate last_message, 
        // since computing the previous last message is complex on client side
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
