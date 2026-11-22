import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { SendChatMessagePayload } from '@/types/Chat/chat';

interface FailedMessage {
  roomId: number;
  payload: SendChatMessagePayload;
}

export const useChatStore = defineStore('chat', () => {
  const isConnected = ref(false);
  const connectionState = ref('initialized');
  const connectionError = ref<string | null>(null);
  const activeRoomId = ref<number | null>(null);
  const failedMessages = ref<Record<number, FailedMessage>>({});

  const setConnected = (value: boolean) => {
    isConnected.value = value;
  };

  const setConnectionState = (state: string) => {
    connectionState.value = state;
    if (state === 'connected') connectionError.value = null;
  };

  const setConnectionError = (message: string | null) => {
    connectionError.value = message;
  };

  const setActiveRoom = (roomId: number | null) => {
    activeRoomId.value = roomId;
  };

  const rememberFailedMessage = (tempId: number, roomId: number, payload: SendChatMessagePayload) => {
    failedMessages.value = { ...failedMessages.value, [tempId]: { roomId, payload } };
  };

  const takeFailedMessage = (tempId: number): FailedMessage | null => {
    const entry = failedMessages.value[tempId] ?? null;
    if (entry) {
      const { [tempId]: _removed, ...rest } = failedMessages.value;
      failedMessages.value = rest;
    }
    return entry;
  };

  const reset = () => {
    isConnected.value = false;
    connectionState.value = 'initialized';
    connectionError.value = null;
    activeRoomId.value = null;
    failedMessages.value = {};
  };

  return {
    isConnected,
    connectionState,
    connectionError,
    activeRoomId,
    failedMessages,
    setConnected,
    setConnectionState,
    setConnectionError,
    setActiveRoom,
    rememberFailedMessage,
    takeFailedMessage,
    reset,
  };
});
