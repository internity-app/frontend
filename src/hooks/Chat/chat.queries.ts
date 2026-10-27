import { useInfiniteQuery, useQuery } from '@tanstack/vue-query';
import { computed } from 'vue';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import { ChatService } from '@/services/Chat/chat.service';
import { CHAT_QUERY_KEYS } from '@/constants/chatQueryKeys';
import { toast } from '@/lib/toast';
import type { ApiErrorResponse } from '@/types/api';
import type { ChatMediaType, ChatRoomFilters } from '@/types/Chat/chat';

const MESSAGES_PER_PAGE = 30;

const onChatQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useChatRoomsInfiniteQuery = (filters: Ref<ChatRoomFilters>, enabled?: Ref<boolean>) => {
  return useInfiniteQuery({
    queryKey: [...CHAT_QUERY_KEYS.rooms, filters],
    queryFn: ({ pageParam }) => ChatService.getRooms({ ...filters.value, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.data.meta.current_page < lastPage.data.meta.last_page ? lastPage.data.meta.current_page + 1 : undefined,
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: onChatQueryError,
  });
};

export const useChatRoomDetailQuery = (roomId: Ref<number | null>) => {
  return useQuery({
    queryKey: computed(() => CHAT_QUERY_KEYS.roomDetail(roomId.value)),
    queryFn: () => ChatService.getRoomDetail(roomId.value as number),
    enabled: () => !!roomId.value,
    throwOnError: onChatQueryError,
  });
};

export const useChatMessagesInfiniteQuery = (roomId: Ref<number | null>) => {
  return useInfiniteQuery({
    queryKey: computed(() => CHAT_QUERY_KEYS.messages(roomId.value)),
    queryFn: ({ pageParam }) => ChatService.getMessages(roomId.value as number, { before_id: pageParam, per_page: MESSAGES_PER_PAGE }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) => (lastPage.data.meta.has_more ? lastPage.data.meta.next_cursor ?? undefined : undefined),
    enabled: () => !!roomId.value,
    throwOnError: onChatQueryError,
  });
};

export const useChatMessageSearchQuery = (roomId: Ref<number | null>, search: Ref<string>, enabled: Ref<boolean>) => {
  return useInfiniteQuery({
    queryKey: computed(() => CHAT_QUERY_KEYS.messageSearch(roomId.value, search.value)),
    queryFn: ({ pageParam }) => ChatService.getMessages(roomId.value as number, { search: search.value, before_id: pageParam, per_page: 30 }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) => (lastPage.data.meta.has_more ? lastPage.data.meta.next_cursor ?? undefined : undefined),
    enabled: () => !!roomId.value && enabled.value,
    throwOnError: onChatQueryError,
  });
};

export const useChatContactsQuery = (search: Ref<string>, enabled: Ref<boolean>) => {
  return useInfiniteQuery({
    queryKey: computed(() => CHAT_QUERY_KEYS.contacts(search.value)),
    queryFn: ({ pageParam }) => ChatService.getContacts({ search: search.value || undefined, per_page: 30, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.data.meta.current_page < lastPage.data.meta.last_page ? lastPage.data.meta.current_page + 1 : undefined,
    enabled: () => enabled.value,
    placeholderData: (previousData) => previousData,
    throwOnError: onChatQueryError,
  });
};

export const useChatMediaQuery = (roomId: Ref<number | null>, type: Ref<ChatMediaType>, enabled: Ref<boolean>) => {
  return useInfiniteQuery({
    queryKey: computed(() => CHAT_QUERY_KEYS.media(roomId.value, type.value)),
    queryFn: ({ pageParam }) => ChatService.getMedia(roomId.value as number, { type: type.value, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.data.meta.current_page < lastPage.data.meta.last_page ? lastPage.data.meta.current_page + 1 : undefined,
    enabled: () => !!roomId.value && enabled.value,
    throwOnError: onChatQueryError,
  });
};

export const useChatFiltersQuery = () => {
  return useQuery({
    queryKey: CHAT_QUERY_KEYS.filters,
    queryFn: () => ChatService.getFilters(),
    throwOnError: onChatQueryError,
  });
};
