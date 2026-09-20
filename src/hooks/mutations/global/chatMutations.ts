import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError, AxiosResponse } from "axios";
import { chatService } from "@/services/global/chatService";
import { queryKeys } from "@/constants/queryKeys";
import {
  ApiErrorResponse,
  ChatMessage,
  ChatRoom,
  ChatRoomDetail,
  ChatFilter,
  ChatFilterPayload,
  BatchDeleteMessagesResponse,
} from "@/types";
import { CreatePrivateRoomPayload, BatchDeleteMessagesPayload, CreateGroupRoomPayload } from "@/schemas/global/chatSchema";

export function useSendMessageMutation(activeRoomId: number | string | null) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ChatMessage>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (data: FormData) => {
      if (!activeRoomId) throw new Error("No active room");
      return await chatService.sendMessage(activeRoomId, data);
    },
    onSuccess: () => {
      if (activeRoomId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(activeRoomId) });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
    },
  });
}

export function useUpdateMessageMutation(
  activeRoomId: number | string | null,
  onSuccessCallback?: () => void
) {
  const queryClient = useQueryClient();

  return useMutation<
    AxiosResponse<ChatMessage>,
    AxiosError<ApiErrorResponse>,
    { id: number | string; message: string }
  >({
    mutationFn: async (data: { id: number | string; message: string }) => {
      return await chatService.updateMessage(data.id, { message: data.message });
    },
    onSuccess: () => {
      if (activeRoomId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(activeRoomId) });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useDeleteMessageMutation(
  activeRoomId: number | string | null,
  onSuccessCallback?: () => void
) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string; data?: void }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await chatService.deleteMessage(id);
    },
    onSuccess: () => {
      if (activeRoomId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(activeRoomId) });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useBatchDeleteMessagesMutation(
  activeRoomId: number | string | null,
  onSuccessCallback?: () => void
) {
  const queryClient = useQueryClient();

  return useMutation<
    AxiosResponse<BatchDeleteMessagesResponse>,
    AxiosError<ApiErrorResponse>,
    BatchDeleteMessagesPayload | number[]
  >({
    mutationFn: async (payload: BatchDeleteMessagesPayload | number[]) => {
      return await chatService.batchDeleteMessages(payload);
    },
    onSuccess: () => {
      if (activeRoomId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(activeRoomId) });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useCreatePrivateRoomMutation(onSuccessCallback?: (room: ChatRoom) => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ChatRoomDetail>, AxiosError<ApiErrorResponse>, CreatePrivateRoomPayload>({
    mutationFn: async (data: CreatePrivateRoomPayload) => {
      return await chatService.createPrivateRoom(data);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      if (res.data && onSuccessCallback) {
        onSuccessCallback(res.data);
      }
    },
  });
}

export function useCreateGroupRoomMutation(onSuccessCallback?: (room: ChatRoom) => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ChatRoomDetail>, AxiosError<ApiErrorResponse>, CreateGroupRoomPayload | FormData>({
    mutationFn: async (data: CreateGroupRoomPayload | FormData) => {
      return await chatService.createGroupRoom(data);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRooms() });
      if (res.data && onSuccessCallback) {
        onSuccessCallback(res.data);
      }
    },
  });
}

export function useUpdateGroupMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ChatRoomDetail>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (data: FormData) => {
      return await chatService.updateGroup(roomId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRoomDetail(roomId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRooms() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useAddGroupMembersMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ChatRoomDetail>, AxiosError<ApiErrorResponse>, number[]>({
    mutationFn: async (memberIds: number[]) => {
      return await chatService.addGroupMembers(roomId, memberIds);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRoomDetail(roomId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRooms() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useKickMemberMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ChatRoomDetail>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (memberId: number | string) => {
      return await chatService.kickMember(roomId, memberId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRoomDetail(roomId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRooms() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useLeaveGroupMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, void>({
    mutationFn: async () => {
      return await chatService.leaveGroup(roomId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRooms() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useSetMemberRoleMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<
    AxiosResponse<ChatRoomDetail>,
    AxiosError<ApiErrorResponse>,
    { memberId: number | string; isAdmin: boolean }
  >({
    mutationFn: async ({ memberId, isAdmin }) => {
      return await chatService.setMemberRole(roomId, memberId, isAdmin);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRoomDetail(roomId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRooms() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useDisbandGroupMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, void>({
    mutationFn: async () => {
      return await chatService.disbandGroup(roomId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRooms() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useMarkRoomAsReadMutation(roomId: number | string) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, void>({
    mutationFn: async () => {
      return await chatService.markRoomAsRead(roomId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRooms() });
    },
  });
}

export function useClearChatMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, void>({
    mutationFn: async () => {
      return await chatService.clearChat(roomId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(roomId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRooms() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useTogglePinMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, boolean | undefined>({
    mutationFn: async (isPinned) => {
      return await chatService.togglePin(roomId, isPinned);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRooms() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useMuteRoomMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, string | null>({
    mutationFn: async (mutedUntil) => {
      return await chatService.muteRoom(roomId, mutedUntil);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRooms() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useCreateChatFilterMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ChatFilter>, AxiosError<ApiErrorResponse>, ChatFilterPayload>({
    mutationFn: async (data: ChatFilterPayload) => {
      return await chatService.createFilter(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatFilters() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useUpdateChatFilterMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<
    AxiosResponse<ChatFilter>,
    AxiosError<ApiErrorResponse>,
    { id: number | string; data: Partial<ChatFilterPayload> }
  >({
    mutationFn: async ({ id, data }) => {
      return await chatService.updateFilter(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatFilters() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}

export function useDeleteChatFilterMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await chatService.deleteFilter(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatFilters() });
      if (onSuccessCallback) onSuccessCallback();
    },
  });
}
