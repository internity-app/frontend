import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { chatService } from "@/services/chatService";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { ApiErrorResponse, ApiResponse, ChatMessage } from "@/types";

export function useSendMessageMutation(activeRoomId: number | null) {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<ChatMessage>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (data: FormData) => {
      if (!activeRoomId) throw new Error("No active room");
      const res = await chatService.sendMessage(activeRoomId, data);
      return res.data;
    },
    onSuccess: () => {
      if (activeRoomId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(activeRoomId) });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
    },
    onError: () => {
      toast.error("Gagal mengirim pesan.");
    },
  });
}

export function useUpdateMessageMutation(activeRoomId: number | null, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<ChatMessage>, AxiosError<ApiErrorResponse>, { id: number; message: string }>({
    mutationFn: async (data: { id: number; message: string }) => {
      const res = await chatService.updateMessage(data.id, { message: data.message });
      return res.data;
    },
    onSuccess: () => {
      if (activeRoomId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(activeRoomId) });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: () => {
      toast.error("Gagal mengubah pesan.");
    },
  });
}

export function useDeleteMessageMutation(activeRoomId: number | null, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<null>, AxiosError<ApiErrorResponse>, number>({
    mutationFn: async (id: number) => {
      const res = await chatService.deleteMessage(id);
      return res.data;
    },
    onSuccess: () => {
      if (activeRoomId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(activeRoomId) });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: () => {
      toast.error("Gagal menghapus pesan.");
    },
  });
}

export function useBatchDeleteMessagesMutation(
  activeRoomId: number | null,
  onSuccessCallback?: () => void
) {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<null>, AxiosError<ApiErrorResponse>, number[]>({
    mutationFn: async (ids: number[]) => {
      const res = await chatService.batchDeleteMessages(ids);
      return res.data;
    },
    onSuccess: () => {
      if (activeRoomId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(activeRoomId) });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: () => {
      toast.error("Gagal menghapus pesan secara massal.");
    },
  });
}
