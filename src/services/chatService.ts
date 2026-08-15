import { api } from "@/lib/api";
import { ChatRoom, ChatMessage, User, ApiResponse, QueryParams } from "@/types";

export const chatService = {
  getRooms: async (params?: QueryParams) => {
    return await api.get<ApiResponse<ChatRoom[]>>("/v1/chats/rooms", { params });
  },

  getRoomMessages: async (roomId: number | string, params?: QueryParams) => {
    return await api.get<ApiResponse<ChatMessage[]>>(`/v1/chats/rooms/${roomId}/messages`, { params });
  },

  getContacts: async (params?: QueryParams) => {
    return await api.get<ApiResponse<User[]>>("/v1/chats/contacts", { params });
  },

  createPrivateRoom: async (data: { recipient_id: number | string }) => {
    return await api.post<ApiResponse<ChatRoom>>("/v1/chats/rooms/private", data);
  },

  createGroupRoom: async (data: { name: string; member_ids: number[] }) => {
    return await api.post<ApiResponse<ChatRoom>>("/v1/chats/rooms/group", data);
  },

  sendMessage: async (roomId: number | string, data: FormData) => {
    return await api.post<ApiResponse<ChatMessage>>(`/v1/chats/rooms/${roomId}/messages`, data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  updateMessage: async (id: number | string, data: { message: string }) => {
    return await api.put<ApiResponse<ChatMessage>>(`/v1/chats/messages/${id}`, data);
  },

  deleteMessage: async (id: number | string) => {
    return await api.delete<ApiResponse<null>>(`/v1/chats/messages/${id}`);
  },

  batchDeleteMessages: async (messageIds: number[]) => {
    return await api.post<ApiResponse<null>>("/v1/chats/messages/batch-delete", { message_ids: messageIds });
  },
};
