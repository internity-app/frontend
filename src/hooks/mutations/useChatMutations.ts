import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError, AxiosResponse } from "axios";
import { chatService } from "@/services/chatService";
import { queryKeys } from "@/constants/queryKeys";
import { ApiErrorResponse, ApiResponse, ChatMessage } from "@/types";

export function useSendMessageMutation(activeRoomId: number | null) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<ChatMessage>>, AxiosError<ApiErrorResponse>, FormData>({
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

export function useUpdateMessageMutation(activeRoomId: number | null, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<ChatMessage>>, AxiosError<ApiErrorResponse>, { id: number; message: string }>({
    mutationFn: async (data: { id: number; message: string }) => {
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

export function useDeleteMessageMutation(activeRoomId: number | null, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<null>>, AxiosError<ApiErrorResponse>, number>({
    mutationFn: async (id: number) => {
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
  activeRoomId: number | null,
  onSuccessCallback?: () => void
) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<null>>, AxiosError<ApiErrorResponse>, number[]>({
    mutationFn: async (ids: number[]) => {
      return await chatService.batchDeleteMessages(ids);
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
