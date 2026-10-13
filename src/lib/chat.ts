import {
  CHAT_AUDIO_EXTENSIONS,
  CHAT_DOCUMENT_EXTENSIONS,
  CHAT_FILE_LIMITS_KB,
  CHAT_IMAGE_EXTENSIONS,
  CHAT_MAX_ATTACHMENTS,
  CHAT_VIDEO_EXTENSIONS,
} from '@/types/Chat/chat';
import type { ChatLastMessage, ChatMessage, ChatMessageType } from '@/types/Chat/chat';

type ChatFileCategory = 'image' | 'video' | 'audio' | 'document';

const getExtension = (fileName: string): string => fileName.split('.').pop()?.toLowerCase() ?? '';

export const resolveStorageUrl = (path: string | null | undefined): string => {
  if (!path) return '';
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  const apiOrigin = String(import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/api\/?$/, '');
  const relative = path.replace(/^\/+/, '');
  return `${apiOrigin}/${relative.startsWith('storage/') ? '' : 'storage/'}${relative}`;
};

export const getChatFileCategory =(file: File): ChatFileCategory | null => {
  const extension = getExtension(file.name);
  if (CHAT_IMAGE_EXTENSIONS.includes(extension)) return 'image';
  if (CHAT_VIDEO_EXTENSIONS.includes(extension)) return 'video';
  if (CHAT_AUDIO_EXTENSIONS.includes(extension)) return 'audio';
  if (CHAT_DOCUMENT_EXTENSIONS.includes(extension)) return 'document';
  return null;
};

export const validateChatFiles = (files: File[], existingCount: number): string | null => {
  if (existingCount + files.length > CHAT_MAX_ATTACHMENTS) {
    return `Maksimal ${CHAT_MAX_ATTACHMENTS} lampiran dalam satu pesan.`;
  }

  for (const file of files) {
    const category = getChatFileCategory(file);
    if (!category) {
      return `Format berkas ${file.name} tidak didukung.`;
    }
    if (file.size / 1024 > CHAT_FILE_LIMITS_KB[category]) {
      return `Ukuran ${file.name} melebihi ${Math.round(CHAT_FILE_LIMITS_KB[category] / 1024)} MB.`;
    }
  }

  return null;
};

export const resolveChatMessageType = (file: File | undefined, isVoiceNote: boolean): ChatMessageType => {
  if (!file) return 'text';
  if (isVoiceNote) return 'audio';
  return getChatFileCategory(file) ?? 'document';
};

export const getInitials = (name: string | null | undefined): string => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
};

export const formatChatTime = (value: string | null | undefined): string =>
  value ? new Date(value).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '';

const startOfDay = (date: Date): number => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export const formatChatDayLabel = (value: string | null | undefined): string => {
  if (!value) return '';
  const date = new Date(value);
  const diffDays = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000);
  if (diffDays === 0) return 'Hari ini';
  if (diffDays === 1) return 'Kemarin';
  return date.toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
};

export const formatChatListTime = (value: string | null | undefined): string => {
  if (!value) return '';
  const date = new Date(value);
  const diffDays = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000);
  if (diffDays === 0) return formatChatTime(value);
  if (diffDays === 1) return 'Kemarin';
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
};

export const formatChatLastSeen = (timestamp: number | null | undefined): string => {
  if (!timestamp) return 'Offline';
  return `Terakhir aktif ${formatChatTime(new Date(timestamp * 1000).toISOString())}`;
};

export const formatFileSize = (bytes: number | null | undefined): string => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const formatDuration = (seconds: number | null | undefined): string => {
  const total = Math.max(0, Math.round(seconds ?? 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const TYPE_PREVIEW: Record<ChatMessageType, string> = {
  text: '',
  image: 'Gambar',
  video: 'Video',
  audio: 'Audio',
  document: 'Dokumen',
  system: '',
};

export const getMessagePreview = (message: ChatLastMessage | ChatMessage | null): string => {
  if (!message) return 'Belum ada pesan';
  if (message.is_deleted) return message.message ?? 'Pesan dihapus';
  if (message.message) return message.message;
  return message.message_type ? TYPE_PREVIEW[message.message_type] || 'Pesan' : 'Pesan';
};
