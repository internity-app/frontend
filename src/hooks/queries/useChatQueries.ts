import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { ChatRoom, ChatMessage } from "@/types";

export const useChatRoomsQuery = (
  page = 1,
  perPage = 15,
  options?: { refetchInterval?: number | false; enabled?: boolean }
) => {
  return useQuery({
    queryKey: [QUERY_KEYS.CHAT_ROOMS, page, perPage],
    queryFn: async () => {
      const res = await api.get("/v1/chats/rooms", {
        params: { page, per_page: perPage },
      });
      const responseData = res.data?.data || res.data || {};
      const data: ChatRoom[] = responseData.data || [];
      const meta = {
        current_page: responseData.current_page || 1,
        last_page: responseData.last_page || 1,
        total: responseData.total || 0,
        per_page: responseData.per_page || perPage,
      };
      return { data, meta };
    },
    refetchInterval: options?.refetchInterval,
    enabled: options?.enabled ?? true,
  });
};

export const useChatMessagesQuery = (
  roomId: number | null,
  page = 1,
  perPage = 30,
  options?: { refetchInterval?: number | false; enabled?: boolean }
) => {
  return useQuery({
    queryKey: [QUERY_KEYS.CHAT_MESSAGES, roomId, page, perPage],
    queryFn: async () => {
      if (!roomId) return { data: [], meta: { current_page: 1, last_page: 1, total: 0 } };
      const res = await api.get(`/v1/chats/rooms/${roomId}/messages`, {
        params: { page, per_page: perPage },
      });
      const responseData = res.data?.data || res.data || {};
      const data: ChatMessage[] = responseData.data || [];
      const meta = {
        current_page: responseData.current_page || 1,
        last_page: responseData.last_page || 1,
        total: responseData.total || 0,
        per_page: responseData.per_page || perPage,
      };
      return { data, meta };
    },
    refetchInterval: options?.refetchInterval,
    enabled: (options?.enabled ?? true) && roomId !== null,
  });
};
