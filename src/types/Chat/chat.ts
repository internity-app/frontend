export type ChatRoomType = 'private' | 'group';
export type ChatMessageType = 'text' | 'image' | 'video' | 'audio' | 'document' | 'system';
export type ChatMessageStatus = 'sent' | 'delivered' | 'read';
export type ChatRoomTab = 'all' | 'unread' | 'groups' | 'direct';
export type ChatMediaType = 'all' | 'image' | 'video' | 'audio' | 'document';

export const CHAT_MAX_MESSAGE_LENGTH = 5000;
export const CHAT_MAX_ATTACHMENTS = 5;
export const CHAT_MIN_SEARCH_LENGTH = 3;
export const CHAT_HEARTBEAT_INTERVAL_MS = 30000;

export const CHAT_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
export const CHAT_VIDEO_EXTENSIONS = ['mp4', 'mov', 'avi', 'webm', 'mkv'];
export const CHAT_AUDIO_EXTENSIONS = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'opus'];
export const CHAT_DOCUMENT_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt', 'zip', 'rar'];

export const CHAT_FILE_LIMITS_KB: Record<'image' | 'video' | 'audio' | 'document', number> = {
  image: 5120,
  video: 30720,
  audio: 10240,
  document: 20480,
};

export const CHAT_ROOM_TAB_OPTIONS: Array<{ value: ChatRoomTab; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'unread', label: 'Belum Dibaca' },
  { value: 'direct', label: 'Pribadi' },
  { value: 'groups', label: 'Grup' },
];

export const CHAT_MEDIA_TYPE_OPTIONS: Array<{ value: ChatMediaType; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'image', label: 'Gambar' },
  { value: 'video', label: 'Video' },
  { value: 'audio', label: 'Audio' },
  { value: 'document', label: 'Dokumen' },
];

export interface ChatAttachment {
  id: number;
  file_path: string;
  file_name: string | null;
  file_size: number | null;
}

export interface ChatMessageSender {
  id: number;
  full_name: string | null;
  role_type: string | null;
}

export interface ChatMessageMetadata {
  is_voice_note?: boolean;
  duration_seconds?: number;
  action?: string;
  actor_id?: number;
}

export interface ChatMessage {
  id: number;
  room_id: number;
  sender: ChatMessageSender | null;
  sender_source: 'web' | 'mobile';
  message: string | null;
  message_type: ChatMessageType;
  metadata: ChatMessageMetadata | null;
  attachment: ChatAttachment | null;
  status: ChatMessageStatus;
  delivered_at: string | null;
  read_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  is_edited: boolean;
  is_deleted: boolean;
  isPending?: boolean;
  isFailed?: boolean;
}

export interface ChatRoomMember {
  id: number;
  full_name: string | null;
  avatar: string | null;
  role_type: string | null;
  is_admin: boolean;
  is_online?: boolean;
  last_seen?: number | null;
  joined_at?: string | null;
}

export interface ChatCounterpart {
  id: number;
  full_name: string | null;
  avatar: string | null;
  is_online: boolean;
  last_seen: number | null;
}

export interface ChatLastMessage {
  id: number;
  sender_id: number | null;
  sender_name: string | null;
  message: string | null;
  message_type: ChatMessageType | null;
  attachment: ChatAttachment | null;
  status: ChatMessageStatus;
  delivered_at: string | null;
  read_at: string | null;
  is_read: boolean;
  is_deleted: boolean;
  created_at: string | null;
}

export interface ChatRoom {
  id: number;
  type: ChatRoomType;
  name: string | null;
  avatar: string | null;
  created_by: number | null;
  creator_name: string | null;
  unread_count: number;
  is_pinned: boolean;
  pinned_at: string | null;
  is_muted: boolean;
  muted_until: string | null;
  is_left: boolean;
  left_at: string | null;
  counterpart: ChatCounterpart | null;
  members: ChatRoomMember[];
  last_message: ChatLastMessage | null;
  created_at: string | null;
}

export interface ChatRoomPermissions {
  can_add_members: boolean;
  can_kick_members: boolean;
  can_edit_group: boolean;
  can_disband: boolean;
  can_transfer_ownership: boolean;
  can_leave: boolean;
  can_change_roles: boolean;
}

export interface ChatRoomDetail {
  id: number;
  type: ChatRoomType;
  name: string | null;
  avatar: string | null;
  created_by: number | null;
  creator_name: string | null;
  is_creator: boolean;
  is_admin: boolean;
  is_pinned: boolean;
  pinned_at: string | null;
  is_muted: boolean;
  muted_until: string | null;
  members_count: number;
  members: ChatRoomMember[];
  permissions: ChatRoomPermissions;
  created_at: string | null;
  updated_at: string | null;
}

export interface ChatMessagesMeta {
  has_more: boolean;
  next_cursor: number | null;
  per_page: number;
  oldest_message_id: number | null;
  newest_message_id: number | null;
  last_read_message_id: number | null;
  unread_count: number;
  is_left: boolean;
  left_at: string | null;
}

export interface ChatMessagesPage {
  items: ChatMessage[];
  meta: ChatMessagesMeta;
}

export interface ChatContact {
  id: number;
  full_name: string;
  username: string;
  avatar_url?: string | null;
  avatar?: string | null;
  role_type?: string | null;
  roles?: string[];
}

export interface ChatFilter {
  id: number;
  name: string;
  sort_order: number | null;
  rooms_count: number;
  room_ids: number[];
  created_at: string | null;
  updated_at: string | null;
}

export interface ChatRoomFilters {
  page?: number;
  filter?: ChatRoomTab;
  filter_id?: number | null;
  search?: string;
}

export interface ChatMessageFilters {
  before_id?: number | null;
  per_page?: number;
  search?: string;
  start_date?: string;
  end_date?: string;
}

export interface ChatContactFilters {
  search?: string;
  per_page?: number;
}

export interface ChatMediaFilters {
  type?: ChatMediaType;
  page?: number;
}

export interface SendChatMessagePayload {
  message?: string;
  attachments?: File[];
  is_voice_note?: boolean;
  duration_seconds?: number;
}

export interface CreatePrivateRoomPayload {
  recipient_id: number;
}

export interface CreateGroupPayload {
  name: string;
  member_ids: number[];
  avatar?: File | null;
}

export interface UpdateGroupPayload {
  name?: string;
  avatar?: File | null;
}

export interface LeaveGroupPayload {
  new_creator_id?: number | null;
}

export interface MuteChatPayload {
  muted_until: string | null;
}

export interface ChatFilterPayload {
  name: string;
  room_ids?: number[];
}

export interface BatchDeleteResult {
  affected_count: number;
  processed_ids: number[];
}

export interface DeliveredResult {
  room_id: number;
  delivered_ids: number[];
}

export interface MessageReadEvent {
  room_id: number;
  user_id: number;
  last_read_message_id: number | null;
  read_at: string;
}

export interface MessageDeliveredEvent {
  room_id: number;
  user_id: number;
  message_ids: number[];
  delivered_at: string;
}

export interface MessagesBatchDeletedEvent {
  room_id: number;
  deleted_message_ids: number[];
  deleted_by_user_id: number;
  deleted_at: string;
}

export type ChatRoomUpdateAction =
  | 'info_updated'
  | 'members_added'
  | 'member_kicked'
  | 'member_left'
  | 'ownership_transferred'
  | 'role_changed'
  | 'disbanded';

export interface RoomUpdatedEvent {
  room_id: number;
  action: ChatRoomUpdateAction;
  data: Record<string, unknown>;
  updated_at: string;
}
