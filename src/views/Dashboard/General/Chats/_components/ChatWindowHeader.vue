<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { ArrowLeft, CheckSquare, Info, Loader2, Search } from '@lucide/vue';
import { formatChatLastSeen } from '@/lib/domain/chat';
import { Button } from '@/components/ui/button';
import type { ChatRoomDetail, ChatRoomMember } from '@/types/Chat/chat';
import ChatAvatar from './ChatAvatar.vue';

const props = defineProps<{
  room: ChatRoomDetail | null;
  counterpart: ChatRoomMember | null;
  searchOpen: boolean;
}>();

const emit = defineEmits<{
  (e: 'back'): void;
  (e: 'open-info'): void;
  (e: 'toggle-search'): void;
  (e: 'start-selection'): void;
}>();

const { t } = useI18n();

const isGroup = computed(() => props.room?.type === 'group');
const isOnline = computed(() => !isGroup.value && !!props.counterpart?.is_online);

const subtitle = computed(() => {
  if (!props.room) return '';
  if (isGroup.value) return t('chats.window.membersCount', { count: props.room.members_count });
  if (!props.counterpart) return '';
  return props.counterpart.is_online ? t('chats.window.online') : formatChatLastSeen(props.counterpart.last_seen);
});
</script>

<template>
  <header class="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-2.5">
    <Button type="button" variant="ghost" size="icon" class="md:hidden" :title="t('common.actions.back')" @click="emit('back')">
      <ArrowLeft />
    </Button>

    <button
      v-if="room"
      type="button"
      class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-1 py-1 text-left outline-none transition-colors hover:bg-slate-50 focus-visible:bg-slate-50"
      :title="t('chats.window.roomInfo')"
      @click="emit('open-info')"
    >
      <ChatAvatar :name="room.name" :src="room.avatar" :is-group="isGroup" :online="isGroup ? null : (counterpart?.is_online ?? false)" />
      <span class="min-w-0">
        <span class="block truncate text-sm font-bold text-navy-internity">{{ room.name }}</span>
        <span :class="['block truncate text-xs', isOnline ? 'font-medium text-green-600' : 'text-slate-500']">{{ subtitle }}</span>
      </span>
    </button>
    <div v-else class="flex flex-1 items-center">
      <Loader2 class="size-5 animate-spin text-teal-internity" />
    </div>

    <div class="flex shrink-0 items-center gap-0.5">
      <Button type="button" variant="ghost" size="icon" :title="t('chats.window.selectMessages')" @click="emit('start-selection')">
        <CheckSquare />
      </Button>
      <Button type="button" :variant="searchOpen ? 'teal' : 'ghost'" size="icon" :title="t('chats.window.searchMessages')" @click="emit('toggle-search')">
        <Search />
      </Button>
      <Button type="button" variant="ghost" size="icon" :title="t('chats.window.roomInfo')" @click="emit('open-info')">
        <Info />
      </Button>
    </div>
  </header>
</template>
