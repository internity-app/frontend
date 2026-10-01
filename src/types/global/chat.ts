import { SendMessagePayload, TransferGroupOwnershipPayload as TransferPayload, LeaveGroupPayload as LeavePayload } from "@/schemas/global/chatSchema";
import { QueryParams } from "@/types/system/common";
export interface ChatMember {
  id: number;
  full_name: string;
  username?: string;
  role_type: string | null;
  avatar?: string | null;
  is_admin?: boolean;
  is_online?: boolean;
  last_seen?: number | null;
  joined_at?: string;
}

interface ChatAttachment {
  id: number;
  file_path: string;
  file_name: string;
  file_size?: number | null;
}

export interface ChatMessage {
  id: number;
  room_id: number;
  sender: ChatMember | null;
  sender_source: "web" | "mobile";
  message: string | null;
  message_type?: "text" | "system" | "attachment" | string;
  metadata?: Record<string, unknown> | null;
  attachment: ChatAttachment | null;
  delivered_at?: string | null;
  read_at: string | null;
  status?: 'sent' | 'delivered' | 'read';
  created_at: string;
  updated_at: string;
  is_edited: boolean;
  is_deleted?: boolean;
}

interface ChatMessagesMeta {
  has_more: boolean;
  per_page: number;
  oldest_message_id: number | null;
  newest_message_id: number | null;
  last_read_message_id: number | null;
  unread_count: number;
  [key: string]: unknown;
}

export interface ChatMessagesResponse {
  items: ChatMessage[];
  meta: ChatMessagesMeta;
}

interface ChatRoomLastMessage {
  id: number;
  sender_id?: number | null;
  sender_name?: string | null;
  message: string | null;
  attachment?: {
    id: number;
    file_name: string;
    file_path: string;
    file_size?: number | null;
  } | null;
  created_at: string;
}

interface ChatRoomCounterpart {
  id: number;
  full_name: string;
  username?: string;
  role_type?: string | null;
  avatar?: string | null;
  is_online: boolean;
  last_seen: number | null;
}

interface ChatRoomPermissions {
  can_add_members: boolean;
  can_kick_members: boolean;
  can_edit_group: boolean;
  can_disband: boolean;
  can_transfer_ownership: boolean;
  can_leave: boolean;
  can_change_roles: boolean;
}

export interface ChatRoom {
  id: number;
  type: "private" | "group";
  name: string | null;
  avatar: string | null;
  created_by: number;
  creator_name: string | null;
  members: ChatMember[];
  unread_count: number;
  is_pinned: boolean;
  pinned_at: string | null;
  is_muted: boolean;
  muted_until: string | null;
  counterpart?: ChatRoomCounterpart | null;
  last_message: ChatRoomLastMessage | null;
  created_at: string;
}

export interface ChatRoomDetail extends ChatRoom {
  is_creator: boolean;
  is_admin: boolean;
  members_count: number;
  permissions: ChatRoomPermissions;
  updated_at: string;
}

export interface ChatFilter {
  id: number;
  user_id?: number;
  name: string;
  sort_order: number;
  rooms_count: number;
  room_ids: number[];
  created_at: string;
  updated_at: string;
}

export interface ChatFilterPayload {
  name: string;
  room_ids?: number[];
  sort_order?: number;
}


export type ChatMessagePayload = SendMessagePayload;

export interface UpdateMessagePayload {
  id: number | string;
  message: string;
}


export interface CreateGroupRoomPayload {
  name: string;
  member_ids: number[];
  avatar?: File | null;
}

export interface UpdateGroupRoomPayload {
  name?: string;
  avatar?: File | null;
}

export interface AddGroupMembersPayload {
  member_ids: number[];
}

export interface SetGroupMemberRolePayload {
  is_admin: boolean;
}

export interface MuteChatRoomPayload {
  muted_until: string | null;
}


export interface BatchDeleteMessagesResponse {
  affected_count: number;
}

export interface MessagesBatchDeletedEvent {
  room_id: number;
  deleted_message_ids: number[];
  deleted_by_user_id: number;
  deleted_at: string;
}

export interface MessageReadEvent {
  room_id: number;
  user_id: number;
  last_read_message_id: number | null;
  read_at: string;
}

export interface RoomUpdatedEvent {
  room_id: number;
  action: string;
  data: Record<string, unknown>;
  updated_at: string;
}

export type TransferGroupOwnershipPayload = TransferPayload;
export type LeaveGroupPayload = LeavePayload;

export interface GetChatMessagesParams extends QueryParams {
  before_id?: number | null;
  start_date?: string;
  end_date?: string;
}
