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
} from "@/types";
import { CreatePrivateRoomPayload, CreateGroupRoomPayload, LeaveGroupPayload, TransferGroupOwnershipPayload } from "@/schemas/global/chatSchema";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useSendMessageMutation(activeRoomId: number | string | null) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ChatMessage>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (data: FormData) => {
      if (!activeRoomId) throw new Error("No active room");
      return await chatService.sendMessage(activeRoomId, data);
    },
    onSuccess: (response) => {
      if (activeRoomId) {
        const newMsg = response.data;
        queryClient.setQueriesData<ChatMessage[]>(
          {
            predicate: (query) => {
              const key = query.queryKey;
              return (
                Array.isArray(key) &&
                key[1] === "chat-messages" &&
                Number(key[2]) === Number(activeRoomId)
              );
            },
          },
          (oldData) => {
            if (!oldData) return [newMsg];
            if (oldData.some((m) => m.id === newMsg.id)) {
              return oldData.map((m) => (m.id === newMsg.id ? newMsg : m));
            }
            return [newMsg, ...oldData];
          }
        );
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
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
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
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
      toast.success("Pesan dihapus");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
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
      toast.success("Obrolan dimulai");
      if (res.data && onSuccessCallback) {
        onSuccessCallback(res.data);
      }
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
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
      toast.success("Grup obrolan dibuat");
      if (res.data && onSuccessCallback) {
        onSuccessCallback(res.data);
      }
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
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
      toast.success("Grup obrolan diperbarui");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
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
      toast.success("Anggota ditambahkan");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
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
      toast.success("Anggota dikeluarkan dari grup");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}


export function useLeaveGroupMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, LeaveGroupPayload | void>({
    mutationFn: async (payload) => {
      return await chatService.leaveGroup(roomId, payload || undefined);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      toast.success(res.data?.message || "Berhasil keluar dari grup");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useTransferGroupOwnershipMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ChatRoomDetail>, AxiosError<ApiErrorResponse>, TransferGroupOwnershipPayload>({
    mutationFn: async (payload) => {
      return await chatService.transferGroupOwnership(roomId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatRoomDetail(roomId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      toast.success("Kepemilikan dipindah");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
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
      toast.success("Peran anggota diperbarui");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDisbandGroupMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, void>({
    mutationFn: async () => {
      return await chatService.disbandGroup(roomId);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      toast.success(res.data?.message || "Grup dibubarkan");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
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
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useMarkRoomAsDeliveredMutation(roomId: number | string) {
  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, void>({
    mutationFn: async () => {
      return await chatService.markRoomAsDelivered(roomId);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useClearChatMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, void>({
    mutationFn: async () => {
      return await chatService.clearChat(roomId);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(roomId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      toast.success(res.data?.message || "Obrolan dibersihkan");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useTogglePinMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, boolean | undefined>({
    mutationFn: async (isPinned) => {
      return await chatService.togglePin(roomId, isPinned);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      toast.success(res.data?.message || "Status pin diperbarui");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useMuteRoomMutation(roomId: number | string, onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, string | null>({
    mutationFn: async (mutedUntil) => {
      return await chatService.muteRoom(roomId, mutedUntil);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      toast.success(res.data?.message || "Status bisu diperbarui");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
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
      toast.success("Filter obrolan dibuat");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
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
      toast.success("Filter obrolan diperbarui");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteChatFilterMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await chatService.deleteFilter(id);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatFilters() });
      toast.success(res.data?.message || "Filter obrolan dihapus");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
export function useBatchDeleteMessagesMutation(onSuccessCallback?: () => void) {
  return useMutation({
    mutationFn: (messageIds: number[]) => chatService.batchDeleteMessages(messageIds),
    onSuccess: (res) => {
      // We can invalidate the active room's messages or manually update cache
      // The easiest is to just let the component refetch or manually remove
      toast.success(`${res.data?.affected_count} Pesan berhasil dihapus`, "Sukses");
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Gagal menghapus pesan"));
    }
  });
}
