<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { BellOff, Check, CheckCheck, Pin } from '@lucide/vue';
import { formatChatListTime, getMessagePreview } from '@/lib/domain/chat';
import type { ChatRoom } from '@/types/Chat/chat';
import ChatAvatar from './ChatAvatar.vue';

const props = defineProps<{
  room: ChatRoom;
  active: boolean;
  currentUserId: number | null;
}>();

const emit = defineEmits<{
  (e: 'select', roomId: number): void;
}>();

const { t } = useI18n();

const hasUnread = computed(() => props.room.unread_count > 0);
const lastMessage = computed(() => props.room.last_message);

const preview = computed(() => {
  const last = lastMessage.value;
  if (!last) return props.room.type === 'group' ? t('chats.list.groupCreated') : t('chat.noMessages');
  const text = getMessagePreview(last);
  if (props.room.type === 'group' && last.sender_name && last.message_type !== 'system') {
    return last.sender_id === props.currentUserId
      ? t('chats.list.you', { text })
      : t('chats.list.senderPreview', { name: last.sender_name, text });
  }
  return text;
});

const showOwnTicks = computed(
  () => props.room.type === 'private' && !!lastMessage.value && lastMessage.value.sender_id === props.currentUserId && !lastMessage.value.is_deleted,
);
</script>

<template>
  <button
    type="button"
    :aria-current="active ? 'true' : undefined"
    :class="[
      'relative flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left outline-none transition-colors focus-visible:bg-slate-100',
      active ? 'bg-teal-internity/10' : 'hover:bg-slate-50',
    ]"
    @click="emit('select', room.id)"
  >
    <span v-if="active" class="absolute inset-y-2 left-0 w-1 rounded-r-full bg-teal-internity" aria-hidden="true"></span>

    <ChatAvatar
      :name="room.name"
      :src="room.avatar"
      :is-group="room.type === 'group'"
      :online="room.type === 'group' ? null : (room.counterpart?.is_online ?? false)"
    />

    <div class="min-w-0 flex-1 space-y-0.5">
      <div class="flex items-center justify-between gap-2">
        <p :class="['truncate text-sm text-navy-internity', hasUnread ? 'font-bold' : 'font-semibold']">{{ room.name }}</p>
        <span :class="['shrink-0 text-xs', hasUnread && !room.is_muted ? 'font-semibold text-teal-internity' : 'text-slate-400']">
          {{ formatChatListTime(lastMessage?.created_at ?? room.created_at) }}
        </span>
      </div>

      <div class="flex items-center justify-between gap-2">
        <p :class="['flex min-w-0 items-center gap-1 text-xs', hasUnread ? 'font-medium text-slate-700' : 'text-slate-500']">
          <template v-if="showOwnTicks">
            <Check v-if="lastMessage?.status === 'sent'" class="size-3.5 shrink-0" />
            <CheckCheck v-else :class="['size-3.5 shrink-0', lastMessage?.status === 'read' ? 'text-sky-500' : '']" />
          </template>
          <span class="truncate">{{ preview }}</span>
        </p>

        <div class="flex shrink-0 items-center gap-1">
          <BellOff v-if="room.is_muted" class="size-3.5 text-slate-400" />
          <Pin v-if="room.is_pinned" class="size-3.5 text-slate-400" />
          <span
            v-if="hasUnread"
            :class="[
              'flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold text-white',
              room.is_muted ? 'bg-slate-400' : 'bg-teal-internity',
            ]"
          >
            {{ room.unread_count > 99 ? '99+' : room.unread_count }}
          </span>
        </div>
      </div>
    </div>
  </button>
</template>
