import { api } from "@/lib/api";
import {
  ChatRoom,
  ChatRoomDetail,
  ChatMessage,
  User,
  PaginatedMeta,
  QueryParams,
  ChatFilter,
  ChatFilterPayload,
  BatchDeleteMessagesResponse,
  ChatMessagesResponse,
} from "@/types";
import { CreatePrivateRoomPayload, CreateGroupRoomPayload, BatchDeleteMessagesPayload } from "@/schemas/global/chatSchema";

export const chatService = {
  getRooms: async (params?: QueryParams) => {
    return await api.get<{ data: ChatRoom[]; meta?: PaginatedMeta }>("/v1/chats/rooms", { params });
  },

  getRoomDetail: async (roomId: number | string) => {
    return await api.get<ChatRoomDetail>(`/v1/chats/rooms/${roomId}`);
  },

  getRoomMessages: async (roomId: number | string, params?: QueryParams & { before_id?: number | null; start_date?: string; end_date?: string; }) => {
    return await api.get<ChatMessagesResponse>(`/v1/chats/rooms/${roomId}/messages`, {
      params,
    });
  },

  getContacts: async (params?: QueryParams) => {
    return await api.get<{ data: User[] }>("/v1/chats/contacts", { params });
  },

  createPrivateRoom: async (data: CreatePrivateRoomPayload) => {
    return await api.post<ChatRoomDetail>("/v1/chats/rooms/private", data);
  },

  createGroupRoom: async (data: CreateGroupRoomPayload | FormData) => {
    const isFormData = data instanceof FormData;
    return await api.post<ChatRoomDetail>("/v1/chats/rooms/group", data, {
      headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
    });
  },

  updateGroup: async (roomId: number | string, data: FormData) => {
    if (!data.has("_method")) {
      data.append("_method", "PUT");
    }
    return await api.post<ChatRoomDetail>(`/v1/chats/rooms/${roomId}`, data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  addGroupMembers: async (roomId: number | string, memberIds: number[]) => {
    return await api.post<ChatRoomDetail>(`/v1/chats/rooms/${roomId}/members`, {
      member_ids: memberIds,
    });
  },

  kickMember: async (roomId: number | string, memberId: number | string) => {
    return await api.delete<ChatRoomDetail>(`/v1/chats/rooms/${roomId}/members/${memberId}`);
  },

  leaveGroup: async (roomId: number | string, data?: { new_creator_id?: number }) => {
    return await api.post<{ message: string }>(`/v1/chats/rooms/${roomId}/leave`, data);
  },

  transferGroupOwnership: async (roomId: number | string, data: { new_owner_id: number }) => {
    return await api.post<ChatRoomDetail>(`/v1/chats/rooms/${roomId}/transfer-ownership`, data);
  },

  setMemberRole: async (roomId: number | string, memberId: number | string, isAdmin: boolean) => {
    return await api.put<ChatRoomDetail>(`/v1/chats/rooms/${roomId}/members/${memberId}/role`, {
      is_admin: isAdmin,
    });
  },

  disbandGroup: async (roomId: number | string) => {
    return await api.delete<{ message: string }>(`/v1/chats/rooms/${roomId}/disband`);
  },

  markRoomAsRead: async (roomId: number | string) => {
    return await api.post<{ message: string }>(`/v1/chats/rooms/${roomId}/read`);
  },

  markRoomAsDelivered: async (roomId: number | string) => {
    return await api.post<{ message: string }>(`/v1/chats/rooms/${roomId}/delivered`);
  },

  getRoomMedia: async (roomId: number | string, params?: { page?: number; per_page?: number }) => {
    return await api.get<ChatMessagesResponse>(`/v1/chats/rooms/${roomId}/media`, { params });
  },

  clearChat: async (roomId: number | string) => {
    return await api.post<{ message: string }>(`/v1/chats/rooms/${roomId}/clear`);
  },

  togglePin: async (roomId: number | string, isPinned?: boolean) => {
    return await api.post<{ message: string }>(`/v1/chats/rooms/${roomId}/pin`, {
      is_pinned: isPinned,
    });
  },

  muteRoom: async (roomId: number | string, mutedUntil: string | null) => {
    return await api.post<{ message: string }>(`/v1/chats/rooms/${roomId}/mute`, {
      muted_until: mutedUntil,
    });
  },

  getFilters: async () => {
    return await api.get<{ data: ChatFilter[] }>("/v1/chats/filters");
  },

  createFilter: async (data: ChatFilterPayload) => {
    return await api.post<ChatFilter>("/v1/chats/filters", data);
  },

  updateFilter: async (id: number | string, data: Partial<ChatFilterPayload>) => {
    return await api.put<ChatFilter>(`/v1/chats/filters/${id}`, data);
  },

  deleteFilter: async (id: number | string) => {
    return await api.delete<{ message: string }>(`/v1/chats/filters/${id}`);
  },

  sendHeartbeat: async () => {
    return await api.post<{ status: string }>("/v1/chats/heartbeat");
  },

  sendMessage: async (roomId: number | string, data: FormData) => {
    return await api.post<ChatMessage>(`/v1/chats/rooms/${roomId}/messages`, data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  updateMessage: async (id: number | string, data: { message: string }) => {
    return await api.put<ChatMessage>(`/v1/chats/messages/${id}`, data);
  },

  deleteMessage: async (id: number | string) => {
    return await api.delete<{ message?: string; data?: void }>(`/v1/chats/messages/${id}`);
  },

  batchDeleteMessages: async (payload: BatchDeleteMessagesPayload | number[]) => {
    const body = Array.isArray(payload) ? { message_ids: payload } : payload;
    return await api.post<BatchDeleteMessagesResponse>("/v1/chats/messages/batch-delete", body);
  },
};
