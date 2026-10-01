import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { chatService } from "@/services/global/chatService";
import { queryKeys } from "@/constants/queryKeys";
import { ApiErrorResponse, ChatRoom, ChatMessage, User, GetChatMessagesParams, ChatRoomDetail } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";


export function useChatRoomsQuery(perPage = DEFAULT_PAGE_SIZE, enabled = true) {
  return useQuery<ChatRoom[], AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.chats({ per_page: perPage }),
    queryFn: async () => {
      const res = await chatService.getRooms({ page: 1, per_page: perPage });
      return res.data.data;
    },
    enabled,
  });
}

export function useChatMessagesQuery(roomId: number | string | null, isWsActive = false, params: GetChatMessagesParams = { per_page: 50 }) { return useQuery<ChatMessage[], AxiosError<ApiErrorResponse>>({ queryKey: queryKeys.chatMessages(roomId || 0, params), queryFn: async () => { if (!roomId) return []; const res = await chatService.getRoomMessages(roomId, params); const items = res.data.items;
      const lastReadId = res.data?.meta?.last_read_message_id;
      
      if (lastReadId !== undefined && lastReadId !== null) {
        return items.map(msg => {
          if (msg.id <= lastReadId && !msg.read_at && msg.status !== 'read') {
            return { ...msg, status: 'read' as const };
          }
          return msg;
        });
      }
      
      return items;
    },
    enabled: !!roomId,
    refetchInterval: isWsActive ? false : 15000,
  });
}

export function useChatContactsQuery(search = "", enabled = true) {
  return useQuery<User[], AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.chatContacts(search),
    queryFn: async () => {
      const res = await chatService.getContacts(search ? { search } : undefined);
      return res.data.data;
    },
    enabled,
  });
}

export function useChatRoomDetailQuery(roomId: number | string | null, enabled = true) {
  return useQuery<ChatRoomDetail, AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.chatRoomDetail(roomId || 0),
    queryFn: async () => {
      if (!roomId) throw new Error("Room ID wajib disertakan");
      const res = await chatService.getRoomDetail(roomId);
      return res.data;
    },
    enabled: Boolean(roomId) && enabled,
  });
}

export function useChatFiltersQuery(enabled = true) {
  return useQuery<import("@/types").ChatFilter[], AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.chatFilters(),
    queryFn: async () => {
      const res = await chatService.getFilters();
      return res.data.data;
    },
    enabled,
  });
}



export function useGetRoomMediaQuery(roomId: number | string | null, perPage = 20, enabled = true) {
  return useQuery<ChatMessage[], AxiosError<ApiErrorResponse>>({
    queryKey: [...queryKeys.chats(), roomId, 'media', perPage],
    queryFn: async () => {
      const res = await chatService.getRoomMedia(roomId!, { per_page: perPage });
      // Depending on how interceptor processes it, the array could be in items or data
      const responseData = res.data as import("@/types").ChatMessagesResponse & { data?: ChatMessage[] };
      return responseData.items || responseData.data || (Array.isArray(res.data) ? (res.data as unknown as ChatMessage[]) : []);
    },
    enabled: !!roomId && enabled,
  });
}


