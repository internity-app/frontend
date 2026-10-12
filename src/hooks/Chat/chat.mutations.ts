import { useMutation, useQueryClient } from '@tanstack/vue-query';
import type { AxiosError } from 'axios';
import { ChatService } from '@/services/Chat/chat.service';
import { CHAT_QUERY_KEYS } from '@/constants/chatQueryKeys';
import { useAuthStore } from '@/stores/auth';
import { useChatStore } from '@/stores/chat';
import { toast } from '@/lib/toast';
import { resolveChatMessageType } from '@/lib/chat';
import {
  applyIncomingMessageToRooms,
  markChatMessageFailed,
  markChatMessagesDeleted,
  patchChatRooms,
  removeChatMessage,
  replaceChatMessage,
  resetChatRoomUnread,
  upsertChatMessage,
} from '@/lib/chatCache';
import type { ApiErrorResponse } from '@/types/api';
import type {
  ChatFilterPayload,
  ChatMessage,
  CreateGroupPayload,
  CreatePrivateRoomPayload,
  LeaveGroupPayload,
  MuteChatPayload,
  SendChatMessagePayload,
  UpdateGroupPayload,
} from '@/types/Chat/chat';

const showError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

const useRoomRefresh = () => {
  const queryClient = useQueryClient();

  return (roomId: number, includeMessages = false) => {
    queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
    queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.roomDetail(roomId) });
    if (includeMessages) {
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.messages(roomId) });
    }
  };
};

export const useSendChatMessageMutation = () => {
  const queryClient = useQueryClient();
  const authStore = useAuthStore();
  const chatStore = useChatStore();

  return useMutation({
    mutationFn: ({ roomId, payload }: { roomId: number; payload: SendChatMessagePayload }) => ChatService.sendMessage(roomId, payload),
    onMutate: ({ roomId, payload }) => {
      const tempId = -Date.now();
      const firstFile = payload.attachments?.[0];
      const user = authStore.user;

      const pending: ChatMessage = {
        id: tempId,
        room_id: roomId,
        sender: user ? { id: user.id, full_name: user.full_name, role_type: user.role_type ?? null } : null,
        sender_source: 'web',
        message: payload.message ?? null,
        message_type: resolveChatMessageType(firstFile, !!payload.is_voice_note),
        metadata: payload.is_voice_note ? { is_voice_note: true, duration_seconds: payload.duration_seconds } : null,
        attachment: firstFile ? { id: tempId, file_path: URL.createObjectURL(firstFile), file_name: firstFile.name, file_size: firstFile.size } : null,
        status: 'sent',
        delivered_at: null,
        read_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_edited: false,
        is_deleted: false,
        isPending: true,
      };

      upsertChatMessage(queryClient, pending);
      return { tempId };
    },
    onSuccess: (res, variables, context) => {
      replaceChatMessage(queryClient, variables.roomId, context.tempId, res.data);
      applyIncomingMessageToRooms(queryClient, res.data, true, false);
      resetChatRoomUnread(queryClient, variables.roomId);
      if ((variables.payload.attachments?.length ?? 0) > 1) {
        queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.messages(variables.roomId) });
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>, variables, context) => {
      if (context) {
        markChatMessageFailed(queryClient, variables.roomId, context.tempId);
        chatStore.rememberFailedMessage(context.tempId, variables.roomId, variables.payload);
      }
      showError(error);
    },
  });
};

export const useUpdateChatMessageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ messageId, message }: { messageId: number; message: string }) => ChatService.updateMessage(messageId, message),
    onSuccess: (res) => {
      toast.success(res.message);
      upsertChatMessage(queryClient, res.data);
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
    },
    onError: showError,
  });
};

export const useDeleteChatMessagesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ messageIds }: { roomId: number; messageIds: number[] }) => ChatService.batchDeleteMessages(messageIds),
    onSuccess: (res, variables) => {
      toast.success(res.message);
      markChatMessagesDeleted(queryClient, variables.roomId, res.data.processed_ids);
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
    },
    onError: showError,
  });
};

export const useDiscardFailedChatMessage = () => {
  const queryClient = useQueryClient();
  const chatStore = useChatStore();

  return (roomId: number, tempId: number): { roomId: number; payload: SendChatMessagePayload } | null => {
    removeChatMessage(queryClient, roomId, tempId);
    return chatStore.takeFailedMessage(tempId);
  };
};

export const useMarkChatReadMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (roomId: number) => ChatService.markAsRead(roomId),
    onSuccess: (_res, roomId) => {
      resetChatRoomUnread(queryClient, roomId);
    },
  });
};

export const useMarkChatDeliveredMutation = () => {
  return useMutation({
    mutationFn: (roomId: number) => ChatService.markAsDelivered(roomId),
  });
};

export const useChatHeartbeatMutation = () => {
  return useMutation({
    mutationFn: () => ChatService.sendHeartbeat(),
  });
};

export const useCreatePrivateRoomMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreatePrivateRoomPayload) => ChatService.createPrivateRoom(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
    },
    onError: showError,
  });
};

export const useCreateGroupMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateGroupPayload) => ChatService.createGroup(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
    },
    onError: showError,
  });
};

export const useUpdateGroupMutation = () => {
  const refresh = useRoomRefresh();

  return useMutation({
    mutationFn: ({ roomId, payload }: { roomId: number; payload: UpdateGroupPayload }) => ChatService.updateGroup(roomId, payload),
    onSuccess: (res, variables) => {
      toast.success(res.message);
      refresh(variables.roomId);
    },
    onError: showError,
  });
};

export const useAddGroupMembersMutation = () => {
  const refresh = useRoomRefresh();

  return useMutation({
    mutationFn: ({ roomId, memberIds }: { roomId: number; memberIds: number[] }) => ChatService.addMembers(roomId, memberIds),
    onSuccess: (res, variables) => {
      toast.success(res.message);
      refresh(variables.roomId, true);
    },
    onError: showError,
  });
};

export const useKickGroupMemberMutation = () => {
  const refresh = useRoomRefresh();

  return useMutation({
    mutationFn: ({ roomId, memberId }: { roomId: number; memberId: number }) => ChatService.kickMember(roomId, memberId),
    onSuccess: (res, variables) => {
      toast.success(res.message);
      refresh(variables.roomId, true);
    },
    onError: showError,
  });
};

export const useSetGroupMemberRoleMutation = () => {
  const refresh = useRoomRefresh();

  return useMutation({
    mutationFn: ({ roomId, memberId, isAdmin }: { roomId: number; memberId: number; isAdmin: boolean }) =>
      ChatService.setMemberRole(roomId, memberId, isAdmin),
    onSuccess: (res, variables) => {
      toast.success(res.message);
      refresh(variables.roomId, true);
    },
    onError: showError,
  });
};

export const useTransferGroupOwnershipMutation = () => {
  const refresh = useRoomRefresh();

  return useMutation({
    mutationFn: ({ roomId, newOwnerId }: { roomId: number; newOwnerId: number }) => ChatService.transferOwnership(roomId, newOwnerId),
    onSuccess: (res, variables) => {
      toast.success(res.message);
      refresh(variables.roomId, true);
    },
    onError: showError,
  });
};

export const useLeaveGroupMutation = () => {
  const refresh = useRoomRefresh();

  return useMutation({
    mutationFn: ({ roomId, payload }: { roomId: number; payload: LeaveGroupPayload }) => ChatService.leaveGroup(roomId, payload),
    onSuccess: (res, variables) => {
      toast.success(res.message);
      refresh(variables.roomId, true);
    },
    onError: showError,
  });
};

export const useDisbandGroupMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (roomId: number) => ChatService.disbandGroup(roomId),
    onSuccess: (res, roomId) => {
      toast.success(res.message);
      queryClient.removeQueries({ queryKey: CHAT_QUERY_KEYS.messages(roomId) });
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
    },
    onError: showError,
  });
};

export const useClearChatMutation = () => {
  const refresh = useRoomRefresh();

  return useMutation({
    mutationFn: (roomId: number) => ChatService.clearChat(roomId),
    onSuccess: (res, roomId) => {
      toast.success(res.message);
      refresh(roomId, true);
    },
    onError: showError,
  });
};

export const useToggleChatPinMutation = () => {
  const queryClient = useQueryClient();
  const refresh = useRoomRefresh();

  return useMutation({
    mutationFn: ({ roomId, isPinned }: { roomId: number; isPinned: boolean }) => ChatService.togglePin(roomId, isPinned),
    onSuccess: (res, variables) => {
      toast.success(res.message);
      patchChatRooms(queryClient, variables.roomId, (room) => ({ ...room, is_pinned: variables.isPinned }));
      refresh(variables.roomId);
    },
    onError: showError,
  });
};

export const useMuteChatMutation = () => {
  const refresh = useRoomRefresh();

  return useMutation({
    mutationFn: ({ roomId, payload }: { roomId: number; payload: MuteChatPayload }) => ChatService.muteRoom(roomId, payload),
    onSuccess: (res, variables) => {
      toast.success(res.message);
      refresh(variables.roomId);
    },
    onError: showError,
  });
};

export const useCreateChatFilterMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ChatFilterPayload) => ChatService.createFilter(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.filters });
    },
    onError: showError,
  });
};

export const useUpdateChatFilterMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ filterId, payload }: { filterId: number; payload: Partial<ChatFilterPayload> }) => ChatService.updateFilter(filterId, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.filters });
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
    },
    onError: showError,
  });
};

export const useDeleteChatFilterMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (filterId: number) => ChatService.deleteFilter(filterId),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.filters });
      queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEYS.rooms });
    },
    onError: showError,
  });
};
