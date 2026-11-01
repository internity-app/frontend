<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useI18n } from 'vue-i18n';
import { FileText, Loader2, Mic, Paperclip, Send, Square, X } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { toast } from '@/lib/toast';
import { formatDuration, validateChatFiles } from '@/lib/chat';
import { formatFileSize } from '@/lib/file';
import { CHAT_MAX_ATTACHMENTS, CHAT_MAX_MESSAGE_LENGTH } from '@/types/Chat/chat';
import type { ChatMessage, SendChatMessagePayload } from '@/types/Chat/chat';

const props = defineProps<{
  disabled: boolean;
  isSaving: boolean;
  editing: ChatMessage | null;
}>();

const emit = defineEmits<{
  (e: 'send', payload: SendChatMessagePayload): void;
  (e: 'save-edit', messageId: number, message: string): void;
  (e: 'cancel-edit'): void;
}>();

const { t } = useI18n();

const formSchema = computed(() => toTypedSchema(z.object({
  message: z.string().max(CHAT_MAX_MESSAGE_LENGTH, t('chats.composer.maxLength', { max: CHAT_MAX_MESSAGE_LENGTH })),
})));

const form = useForm({
  validationSchema: formSchema,
  initialValues: { message: '' },
});

const attachments = ref<File[]>([]);
const fileInput = ref<HTMLInputElement | null>(null);
const isRecording = ref(false);
const recordingSeconds = ref(0);

let recorder: MediaRecorder | null = null;
let recordedChunks: Blob[] = [];
let recordingTimer: ReturnType<typeof setInterval> | null = null;
let recordingStream: MediaStream | null = null;
let cancelledRecording = false;

const isEditing = computed(() => !!props.editing);
const canRecord = computed(() => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia);
const hasContent = computed(() => (form.values.message ?? '').trim().length > 0 || attachments.value.length > 0);

watch(
  () => props.editing,
  (message) => {
    attachments.value = [];
    form.resetForm({ values: { message: message?.message ?? '' } });
  }
);

const handleFilesSelected = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = '';
  if (files.length === 0) return;

  const error = validateChatFiles(files, attachments.value.length);
  if (error) {
    toast.error(error);
    return;
  }
  attachments.value = [...attachments.value, ...files];
};

const removeAttachment = (index: number) => {
  attachments.value = attachments.value.filter((_, fileIndex) => fileIndex !== index);
};

const submit = form.handleSubmit((values) => {
  const text = values.message.trim();

  if (props.editing) {
    if (text && text !== props.editing.message) emit('save-edit', props.editing.id, text);
    else emit('cancel-edit');
    return;
  }

  if (!text && attachments.value.length === 0) return;

  emit('send', { message: text || undefined, attachments: attachments.value.length > 0 ? attachments.value : undefined });
  attachments.value = [];
  form.resetForm({ values: { message: '' } });
});

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    submit();
  }
  if (event.key === 'Escape' && props.editing) {
    emit('cancel-edit');
  }
};

const stopRecordingTimer = () => {
  if (recordingTimer) clearInterval(recordingTimer);
  recordingTimer = null;
};

const releaseStream = () => {
  recordingStream?.getTracks().forEach((track) => track.stop());
  recordingStream = null;
};

const startRecording = async () => {
  if (!canRecord.value || isRecording.value) return;

  try {
    recordingStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    toast.error(t('chats.composer.micPermission'));
    return;
  }

  recordedChunks = [];
  cancelledRecording = false;
  recorder = new MediaRecorder(recordingStream);
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) recordedChunks.push(event.data);
  };
  recorder.onstop = () => {
    const duration = recordingSeconds.value;
    stopRecordingTimer();
    releaseStream();
    isRecording.value = false;
    recordingSeconds.value = 0;

    if (cancelledRecording || recordedChunks.length === 0) return;

    const file = new File(recordedChunks, 'voice-note.webm', { type: recorder?.mimeType || 'audio/webm' });
    const error = validateChatFiles([file], 0);
    if (error) {
      toast.error(error);
      return;
    }
    emit('send', { attachments: [file], is_voice_note: true, duration_seconds: duration });
  };

  recorder.start();
  isRecording.value = true;
  recordingSeconds.value = 0;
  recordingTimer = setInterval(() => {
    recordingSeconds.value += 1;
  }, 1000);
};

const stopRecording = () => {
  if (recorder && recorder.state !== 'inactive') recorder.stop();
};

const cancelRecording = () => {
  cancelledRecording = true;
  stopRecording();
};

onBeforeUnmount(() => {
  cancelledRecording = true;
  if (recorder && recorder.state !== 'inactive') recorder.stop();
  stopRecordingTimer();
  releaseStream();
});
</script>

<template>
  <div class="border-t border-slate-200 bg-white p-3">
    <div v-if="isEditing" class="mb-2 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
      <span>{{ t('chats.composer.editing') }}</span>
      <Button type="button" variant="ghost" size="icon-xs" @click="emit('cancel-edit')">
        <X class="size-4" />
      </Button>
    </div>

    <div v-if="attachments.length > 0" class="mb-2 flex flex-wrap gap-2">
      <div v-for="(file, index) in attachments" :key="`${file.name}-${index}`" class="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs">
        <FileText class="w-4 h-4 text-teal-internity" />
        <span class="max-w-32 truncate">{{ file.name }}</span>
        <span class="text-slate-400">{{ formatFileSize(file.size) }}</span>
        <Button type="button" variant="destructive" size="icon-xs" @click="removeAttachment(index)">
          <X class="size-3.5" />
        </Button>
      </div>
    </div>

    <div v-if="isRecording" class="flex items-center gap-3">
      <span class="h-3 w-3 animate-pulse rounded-full bg-red-500"></span>
      <span class="text-sm font-medium text-slate-700">{{ t('chats.composer.recording', { duration: formatDuration(recordingSeconds) }) }}</span>
      <div class="ml-auto flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" @click="cancelRecording">{{ t('chats.composer.cancel') }}</Button>
        <Button type="button" variant="navy" size="sm" @click="stopRecording">
          <Square class="w-4 h-4" /> {{ t('chats.composer.send') }}
        </Button>
      </div>
    </div>

    <form v-else class="flex items-end gap-2" @submit.prevent="submit">
      <template v-if="!isEditing">
        <input ref="fileInput" type="file" multiple class="hidden" @change="handleFilesSelected" />
        <Button
          type="button"
          variant="outline"
          size="icon"
          :title="t('chats.composer.attach')"
          :disabled="disabled || attachments.length >= CHAT_MAX_ATTACHMENTS"
          @click="fileInput?.click()"
        >
          <Paperclip class="w-4 h-4" />
        </Button>
      </template>

      <FormField name="message">
        <FormItem class="min-w-0 flex-1 space-y-0">
          <FormControl>
            <Textarea
              :model-value="form.values.message"
              rows="1"
              class="max-h-32 min-h-10 resize-none"
              :disabled="disabled"
              :placeholder="t('chats.composer.placeholder')"
              @update:model-value="form.setFieldValue('message', String($event))"
              @keydown="handleKeydown"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <Button v-if="!isEditing && !hasContent && canRecord" type="button" variant="outline" size="icon" :title="t('chats.composer.record')" :disabled="disabled" @click="startRecording">
        <Mic class="w-4 h-4" />
      </Button>
      <Button v-else type="submit" variant="navy" size="icon" :title="isEditing ? t('chats.composer.saveChanges') : t('chats.composer.send')" :disabled="disabled || isSaving || !hasContent">
        <Loader2 v-if="isSaving" class="w-4 h-4 animate-spin" />
        <Send v-else class="w-4 h-4" />
      </Button>
    </form>
  </div>
</template>
