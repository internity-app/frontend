import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError, AxiosResponse } from "axios";
import { chatService } from "@/services/chatService";
import { queryKeys } from "@/constants/queryKeys";
import {
  ApiErrorResponse,
  ChatMessage,
  ChatRoom,
  CreatePrivateRoomPayload,
  CreateGroupRoomPayload,
  BatchDeleteMessagesPayload,
  BatchDeleteMessagesResponse,
} from "@/types";

export function useSendMessageMutation(activeRoomId: number | string | null) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: ChatMessage }>, AxiosError<ApiErrorResponse>, FormData>({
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
    AxiosResponse<{ data: ChatMessage }>,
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
    AxiosResponse<{ data: BatchDeleteMessagesResponse }>,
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

  return useMutation<AxiosResponse<{ data: ChatRoom }>, AxiosError<ApiErrorResponse>, CreatePrivateRoomPayload>({
    mutationFn: async (data: CreatePrivateRoomPayload) => {
      return await chatService.createPrivateRoom(data);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      if (res.data?.data && onSuccessCallback) {
        onSuccessCallback(res.data.data);
      }
    },
  });
}

export function useCreateGroupRoomMutation(onSuccessCallback?: (room: ChatRoom) => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: ChatRoom }>, AxiosError<ApiErrorResponse>, CreateGroupRoomPayload>({
    mutationFn: async (data: CreateGroupRoomPayload) => {
      return await chatService.createGroupRoom(data);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      if (res.data?.data && onSuccessCallback) {
        onSuccessCallback(res.data.data);
      }
    },
  });
}
