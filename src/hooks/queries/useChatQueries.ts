import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { chatService } from "@/services/chatService";
import { queryKeys } from "@/constants/queryKeys";
import { ApiErrorResponse, ChatRoom, ChatMessage } from "@/types";

export function useChatRoomsQuery(perPage = 50, enabled = true) {
  return useQuery<ChatRoom[], AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.chats({ per_page: perPage }),
    queryFn: async () => {
      const res = await chatService.getRooms({ page: 1, per_page: perPage });
      return res.data?.data || [];
    },
    enabled,
    refetchInterval: 10000, // Selalu polling tiap 10 detik untuk mendeteksi chat baru sebagai fallback WebSocket
  });
}

export function useChatMessagesQuery(roomId: number | null, perPage = 100, isWsActive = false) {
  return useQuery<ChatMessage[], AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.chatMessages(roomId || 0, { per_page: perPage }),
    queryFn: async () => {
      if (!roomId) return [];
      const res = await chatService.getRoomMessages(roomId, { page: 1, per_page: perPage });
      return res.data?.data || [];
    },
    enabled: !!roomId,
    refetchInterval: isWsActive ? false : 5000, // Matikan polling jika WebSocket aktif
  });
}
