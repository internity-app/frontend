<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { AlertCircle, Check, CheckCheck, Clock, FileText, Mic, Pencil, RotateCcw, Trash2, X } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { formatChatTime, formatDuration } from '@/lib/chat';
import { formatFileSize, resolveStorageUrl } from '@/lib/file';
import type { ChatMessage } from '@/types/Chat/chat';
import ChatAttachmentDialog from './ChatAttachmentDialog.vue';
import ChatSelectMark from './ChatSelectMark.vue';

const props = defineProps<{
  message: ChatMessage;
  isOwn: boolean;
  /** Admin ruang boleh menghapus pesan anggota lain, tetapi tidak mengubahnya. */
  isRoomAdmin?: boolean;
  showSender: boolean;
  showStatus: boolean;
  /** Pesan lanjutan dari pengirim yang sama: jarak rapat dan tanpa nama pengirim. */
  continuation?: boolean;
  selecting?: boolean;
  selected?: boolean;
}>();

const emit = defineEmits<{
  (e: 'toggle-select', message: ChatMessage): void;
  (e: 'edit', message: ChatMessage): void;
  (e: 'delete', message: ChatMessage): void;
  (e: 'retry', message: ChatMessage): void;
  (e: 'discard', message: ChatMessage): void;
}>();

const { t } = useI18n();

const isPreviewOpen = ref(false);
const attachmentUrl = computed(() => resolveStorageUrl(props.message.attachment?.file_path));
const isSettled = computed(
  () => !props.message.is_deleted && !props.message.isPending && !props.message.isFailed && props.message.id > 0
);
const canManage = computed(() => (props.isOwn || props.isRoomAdmin) && isSettled.value);
const canEdit = computed(() => props.isOwn && isSettled.value);
const isVoiceNote = computed(() => !!props.message.metadata?.is_voice_note);
const isSelectMode = computed(() => !!props.selecting && canManage.value);
const spacing = computed(() => (props.continuation ? 'mt-0.5' : 'mt-3'));

const handleRowClick = () => {
  if (isSelectMode.value) emit('toggle-select', props.message);
};
</script>

<template>
  <div
    v-if="message.message_type === 'system'"
    :class="['group mt-3 flex items-center justify-center gap-2', isSelectMode ? 'cursor-pointer' : '']"
    @click="handleRowClick"
  >
    <ChatSelectMark v-if="isSelectMode" :selected="selected" />
    <span :class="['rounded-full bg-slate-200/70 px-3 py-1 text-center text-xs text-slate-600', selecting ? 'pointer-events-none' : '']">{{ message.message }}</span>
    <Button
      v-if="canManage && !selecting"
      type="button"
      variant="destructive"
      size="icon-xs"
      class="opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
      :title="t('chats.bubble.deleteMessage')"
      @click="emit('delete', message)"
    >
      <Trash2 />
    </Button>
  </div>

  <div
    v-else
    :class="['group flex w-full items-center gap-2', spacing, isOwn ? 'justify-end' : 'justify-start', isSelectMode ? 'cursor-pointer' : '']"
    @click="handleRowClick"
  >
    <ChatSelectMark v-if="isSelectMode" :selected="selected" class="mr-auto" />

    <div :class="['relative flex max-w-4/5 flex-col gap-1 sm:max-w-sm md:max-w-md lg:max-w-lg', isOwn ? 'items-end' : 'items-start', selecting ? 'pointer-events-none' : '']">
      <span v-if="showSender && !isOwn && !continuation" class="px-1 text-xs font-semibold text-teal-internity">{{ message.sender?.full_name }}</span>

      <div
        :class="[
          'relative rounded-2xl px-3 py-2 text-sm shadow-sm',
          isOwn ? 'rounded-br-md bg-teal-internity text-white' : 'rounded-bl-md border border-slate-200 bg-white text-slate-800',
          message.isFailed ? 'ring-2 ring-red-300' : '',
          message.isPending ? 'opacity-70' : '',
        ]"
      >
        <p v-if="message.is_deleted" class="italic opacity-70">{{ message.message ?? t('chats.bubble.deleted') }}</p>

        <template v-else>
          <template v-if="message.attachment">
            <button v-if="message.message_type === 'image'" type="button" class="block w-full cursor-zoom-in" :aria-label="message.attachment.file_name ?? t('chats.bubble.image')" @click="isPreviewOpen = true">
              <img :src="attachmentUrl" :alt="message.attachment.file_name ?? t('chats.bubble.image')" class="mb-1 max-h-64 w-full rounded-lg object-cover" />
            </button>
            <video v-else-if="message.message_type === 'video'" :src="attachmentUrl" controls class="mb-1 max-h-64 w-full rounded-lg"></video>
            <div v-else-if="message.message_type === 'audio'" class="mb-1 flex flex-col gap-1">
              <span v-if="isVoiceNote" class="flex items-center gap-1 text-xs opacity-80">
                <Mic class="size-3.5" /> {{ t('chats.bubble.voiceNote', { duration: formatDuration(message.metadata?.duration_seconds) }) }}
              </span>
              <audio :src="attachmentUrl" controls class="w-full"></audio>
            </div>
            <button
              v-else
              type="button"
              :class="['mb-1 flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left', isOwn ? 'bg-white/15 hover:bg-white/25' : 'bg-slate-50 hover:bg-slate-100']"
              @click="isPreviewOpen = true"
            >
              <span :class="['flex size-9 shrink-0 items-center justify-center rounded-lg', isOwn ? 'bg-white/20' : 'bg-teal-internity/10 text-teal-internity']">
                <FileText class="size-5" />
              </span>
              <span class="min-w-0">
                <span class="block truncate text-sm font-medium">{{ message.attachment.file_name ?? t('chats.bubble.document') }}</span>
                <span class="block text-xs opacity-70">{{ formatFileSize(message.attachment.file_size) }}</span>
              </span>
            </button>
            <ChatAttachmentDialog
              v-if="message.message_type === 'image' || message.message_type === 'document'"
              v-model:open="isPreviewOpen"
              :url="attachmentUrl"
              :kind="message.message_type === 'image' ? 'image' : 'document'"
              :file-name="message.attachment.file_name"
              :file-size="message.attachment.file_size"
            />
          </template>
          <p v-if="message.message" class="whitespace-pre-wrap break-words">{{ message.message }}</p>
        </template>

        <div :class="['mt-1 flex items-center justify-end gap-1 text-xs', isOwn ? 'text-white/70' : 'text-slate-400']">
          <span v-if="message.is_edited && !message.is_deleted">{{ t('chats.bubble.edited') }}</span>
          <span>{{ formatChatTime(message.created_at) }}</span>
          <template v-if="isOwn && showStatus && !message.is_deleted">
            <Clock v-if="message.isPending" class="size-3.5" />
            <AlertCircle v-else-if="message.isFailed" class="size-3.5 text-red-300" />
            <Check v-else-if="message.status === 'sent'" class="size-3.5" />
            <CheckCheck v-else :class="['size-3.5', message.status === 'read' ? 'text-sky-300' : '']" />
          </template>
        </div>
      </div>

      <div v-if="message.isFailed" class="flex items-center gap-2 px-1 text-xs text-red-500">
        <span>{{ t('chats.bubble.sendFailed') }}</span>
        <Button type="button" variant="link" size="xs" @click="emit('retry', message)">
          <RotateCcw /> {{ t('chats.bubble.retry') }}
        </Button>
        <Button type="button" variant="link" size="xs" @click="emit('discard', message)">
          <X /> {{ t('chats.bubble.discard') }}
        </Button>
      </div>

      <div
        v-if="canManage && !selecting"
        :class="[
          'absolute top-1/2 hidden -translate-y-1/2 gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 sm:flex',
          isOwn ? 'right-full mr-2' : 'left-full ml-2',
        ]"
      >
        <Button v-if="canEdit" type="button" variant="outline" size="icon-xs" :title="t('chats.bubble.editMessage')" @click="emit('edit', message)">
          <Pencil />
        </Button>
        <Button type="button" variant="destructive" size="icon-xs" :title="t('chats.bubble.deleteMessage')" @click="emit('delete', message)">
          <Trash2 />
        </Button>
      </div>
    </div>
  </div>
</template>
