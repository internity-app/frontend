import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  BatchDeleteResult,
  ChatContact,
  ChatContactFilters,
  ChatFilter,
  ChatFilterPayload,
  ChatMediaFilters,
  ChatMessage,
  ChatMessageFilters,
  ChatMessagesPage,
  ChatRoom,
  ChatRoomDetail,
  ChatRoomFilters,
  CreateGroupPayload,
  CreatePrivateRoomPayload,
  DeliveredResult,
  LeaveGroupPayload,
  MuteChatPayload,
  SendChatMessagePayload,
  UpdateGroupPayload,
} from '@/types/Chat/chat';

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

const toSendFormData = (payload: SendChatMessagePayload): FormData => {
  const formData = new FormData();
  if (payload.message) formData.append('message', payload.message);
  payload.attachments?.forEach((file) => formData.append('attachments[]', file));
  if (payload.is_voice_note) {
    formData.append('is_voice_note', '1');
    if (payload.duration_seconds !== undefined) formData.append('duration_seconds', String(payload.duration_seconds));
  }
  return formData;
};

const toGroupFormData = (payload: CreateGroupPayload | UpdateGroupPayload): FormData => {
  const formData = new FormData();
  if (payload.name) formData.append('name', payload.name);
  if ('member_ids' in payload) payload.member_ids.forEach((id) => formData.append('member_ids[]', String(id)));
  if (payload.avatar) formData.append('avatar', payload.avatar);
  return formData;
};

export const ChatService = {
  getRooms: async (params?: ChatRoomFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<ChatRoom>>>('v1/chats/rooms', { params });
    return response.data;
  },

  getRoomDetail: async (roomId: number) => {
    const response = await api.get<ApiResponse<ChatRoomDetail>>(`v1/chats/rooms/${roomId}`);
    return response.data;
  },

  getContacts: async (params?: ChatContactFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<ChatContact>>>('v1/chats/contacts', { params });
    return response.data;
  },

  createPrivateRoom: async (payload: CreatePrivateRoomPayload) => {
    const response = await api.post<ApiResponse<ChatRoomDetail>>('v1/chats/rooms/private', payload);
    return response.data;
  },

  createGroup: async (payload: CreateGroupPayload) => {
    const response = await api.post<ApiResponse<ChatRoomDetail>>('v1/chats/rooms/group', toGroupFormData(payload), MULTIPART);
    return response.data;
  },

  updateGroup: async (roomId: number, payload: UpdateGroupPayload) => {
    const formData = toGroupFormData(payload);
    formData.append('_method', 'PUT');
    const response = await api.post<ApiResponse<ChatRoomDetail>>(`v1/chats/rooms/${roomId}`, formData, MULTIPART);
    return response.data;
  },

  addMembers: async (roomId: number, memberIds: number[]) => {
    const response = await api.post<ApiResponse<ChatRoomDetail>>(`v1/chats/rooms/${roomId}/members`, { member_ids: memberIds });
    return response.data;
  },

  kickMember: async (roomId: number, memberId: number) => {
    const response = await api.delete<ApiResponse<ChatRoomDetail>>(`v1/chats/rooms/${roomId}/members/${memberId}`);
    return response.data;
  },

  setMemberRole: async (roomId: number, memberId: number, isAdmin: boolean) => {
    const response = await api.put<ApiResponse<ChatRoomDetail>>(`v1/chats/rooms/${roomId}/members/${memberId}/role`, { is_admin: isAdmin });
    return response.data;
  },

  transferOwnership: async (roomId: number, newOwnerId: number) => {
    const response = await api.post<ApiResponse<ChatRoomDetail>>(`v1/chats/rooms/${roomId}/transfer-ownership`, { new_owner_id: newOwnerId });
    return response.data;
  },

  leaveGroup: async (roomId: number, payload: LeaveGroupPayload) => {
    const response = await api.post<ApiResponse<null>>(`v1/chats/rooms/${roomId}/leave`, payload);
    return response.data;
  },

  disbandGroup: async (roomId: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/chats/rooms/${roomId}/disband`);
    return response.data;
  },

  getMessages: async (roomId: number, params?: ChatMessageFilters) => {
    const response = await api.get<ApiResponse<ChatMessagesPage>>(`v1/chats/rooms/${roomId}/messages`, { params });
    return response.data;
  },

  getMedia: async (roomId: number, params?: ChatMediaFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<ChatMessage>>>(`v1/chats/rooms/${roomId}/media`, { params });
    return response.data;
  },

  sendMessage: async (roomId: number, payload: SendChatMessagePayload) => {
    const response = await api.post<ApiResponse<ChatMessage>>(`v1/chats/rooms/${roomId}/messages`, toSendFormData(payload), MULTIPART);
    return response.data;
  },

  updateMessage: async (messageId: number, message: string) => {
    const response = await api.put<ApiResponse<ChatMessage>>(`v1/chats/messages/${messageId}`, { message });
    return response.data;
  },

  batchDeleteMessages: async (messageIds: number[]) => {
    const response = await api.post<ApiResponse<BatchDeleteResult>>('v1/chats/messages/batch-delete', { message_ids: messageIds });
    return response.data;
  },

  markAsRead: async (roomId: number) => {
    const response = await api.post<ApiResponse<null>>(`v1/chats/rooms/${roomId}/read`);
    return response.data;
  },

  markAsDelivered: async (roomId: number) => {
    const response = await api.post<ApiResponse<DeliveredResult>>(`v1/chats/rooms/${roomId}/delivered`);
    return response.data;
  },

  clearChat: async (roomId: number) => {
    const response = await api.post<ApiResponse<null>>(`v1/chats/rooms/${roomId}/clear`);
    return response.data;
  },

  togglePin: async (roomId: number, isPinned: boolean) => {
    const response = await api.post<ApiResponse<null>>(`v1/chats/rooms/${roomId}/pin`, { is_pinned: isPinned });
    return response.data;
  },

  muteRoom: async (roomId: number, payload: MuteChatPayload) => {
    const response = await api.post<ApiResponse<null>>(`v1/chats/rooms/${roomId}/mute`, payload);
    return response.data;
  },

  getFilters: async () => {
    const response = await api.get<ApiResponse<ChatFilter[]>>('v1/chats/filters');
    return response.data;
  },

  createFilter: async (payload: ChatFilterPayload) => {
    const response = await api.post<ApiResponse<ChatFilter>>('v1/chats/filters', payload);
    return response.data;
  },

  updateFilter: async (filterId: number, payload: Partial<ChatFilterPayload>) => {
    const response = await api.put<ApiResponse<ChatFilter>>(`v1/chats/filters/${filterId}`, payload);
    return response.data;
  },

  deleteFilter: async (filterId: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/chats/filters/${filterId}`);
    return response.data;
  },

  sendHeartbeat: async () => {
    const response = await api.post<ApiResponse<null>>('v1/chats/heartbeat');
    return response.data;
  },
};
