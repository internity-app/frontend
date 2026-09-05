import { api } from "@/lib/api";
import {
  ChatRoom,
  ChatMessage,
  User,
  PaginatedMeta,
  QueryParams,
  CreatePrivateRoomPayload,
  CreateGroupRoomPayload,
  BatchDeleteMessagesPayload,
  BatchDeleteMessagesResponse,
} from "@/types";

export const chatService = {
  getRooms: async (params?: QueryParams) => {
    return await api.get<{ data: ChatRoom[]; meta?: PaginatedMeta }>("/v1/chats/rooms", { params });
  },

  getRoomMessages: async (roomId: number | string, params?: QueryParams) => {
    return await api.get<{ data: ChatMessage[]; meta?: PaginatedMeta }>(`/v1/chats/rooms/${roomId}/messages`, {
      params,
    });
  },

  getContacts: async (params?: QueryParams) => {
    return await api.get<{ data: User[] }>("/v1/chats/contacts", { params });
  },

  createPrivateRoom: async (data: CreatePrivateRoomPayload) => {
    return await api.post<{ data: ChatRoom }>("/v1/chats/rooms/private", data);
  },

  createGroupRoom: async (data: CreateGroupRoomPayload) => {
    return await api.post<{ data: ChatRoom }>("/v1/chats/rooms/group", data);
  },

  sendMessage: async (roomId: number | string, data: FormData) => {
    return await api.post<{ data: ChatMessage }>(`/v1/chats/rooms/${roomId}/messages`, data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  updateMessage: async (id: number | string, data: { message: string }) => {
    return await api.put<{ data: ChatMessage }>(`/v1/chats/messages/${id}`, data);
  },

  deleteMessage: async (id: number | string) => {
    return await api.delete<{ message?: string; data?: void }>(`/v1/chats/messages/${id}`);
  },

  batchDeleteMessages: async (payload: BatchDeleteMessagesPayload | number[]) => {
    const body = Array.isArray(payload) ? { message_ids: payload } : payload;
    return await api.post<{ data: BatchDeleteMessagesResponse }>("/v1/chats/messages/batch-delete", body);
  },
};
