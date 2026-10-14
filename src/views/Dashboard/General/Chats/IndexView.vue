<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { MessagesSquare, WifiOff } from 'lucide-vue-next';
import { useChatStore } from '@/stores/chat';
import ChatFilterDialog from './_components/ChatFilterDialog.vue';
import ChatRoomInfoDialog from './_components/ChatRoomInfoDialog.vue';
import ChatRoomList from './_components/ChatRoomList.vue';
import ChatWindow from './_components/ChatWindow.vue';
import NewChatDialog from './_components/NewChatDialog.vue';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const chatStore = useChatStore();

const activeRoomId = computed(() => {
  const raw = Array.isArray(route.params.roomId) ? route.params.roomId[0] : route.params.roomId;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
});

const showNewChat = ref(false);
const showInfo = ref(false);
const showFilters = ref(false);

const selectRoom = (roomId: number) => {
  router.push({ name: 'general.chats', params: { roomId } });
};

const closeRoom = () => {
  router.push({ name: 'general.chats' });
};

const handleRoomRemoved = () => {
  router.replace({ name: 'general.chats' });
};
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col gap-4">
    <div v-if="!chatStore.isConnected" class="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
      <WifiOff class="w-4 h-4 shrink-0" />
      <span>
        {{ t('chats.index.connectionWarning') }}
        <span class="font-mono">[{{ chatStore.connectionState }}<template v-if="chatStore.connectionError"> · {{ chatStore.connectionError }}</template>]</span>
      </span>
    </div>

    <div class="flex min-h-0 flex-1 overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
      <div :class="['w-full shrink-0 border-r border-slate-200 md:flex md:w-80 lg:w-96', activeRoomId ? 'hidden' : 'flex']">
        <div class="h-full w-full">
          <ChatRoomList
            :active-room-id="activeRoomId"
            @select="selectRoom"
            @new-chat="showNewChat = true"
            @manage-filters="showFilters = true"
          />
        </div>
      </div>

      <div :class="['min-w-0 flex-1 md:flex', activeRoomId ? 'flex' : 'hidden']">
        <div class="h-full w-full">
          <ChatWindow v-if="activeRoomId" :key="activeRoomId" :room-id="activeRoomId" @back="closeRoom" @open-info="showInfo = true" />
          <div v-else class="flex h-full flex-col items-center justify-center gap-3 bg-slate-50 text-slate-400">
            <MessagesSquare class="w-14 h-14" />
            <p class="text-sm">{{ t('chats.index.selectPrompt') }}</p>
          </div>
        </div>
      </div>
    </div>

    <NewChatDialog v-model:open="showNewChat" @room-created="selectRoom" />
    <ChatFilterDialog v-model:open="showFilters" />
    <ChatRoomInfoDialog v-model:open="showInfo" :room-id="activeRoomId" @room-removed="handleRoomRemoved" />
  </div>
</template>
