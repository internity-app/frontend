export interface ChatMember {
  id: number;
  full_name: string;
  role_type: string | null;
}

export interface ChatRoomLastMessage {
  id: number;
  sender_id?: number | null;
  sender_name?: string | null;
  message: string | null;
  attachment?: {
    id: number;
    file_name: string;
    file_path: string;
  } | null;
  created_at: string;
}

export interface ChatRoom {
  id: number;
  type: "private" | "group";
  name?: string | null;
  created_by: number;
  creator_name: string | null;
  members: ChatMember[];
  last_message: ChatRoomLastMessage | null;
  created_at: string;
}

export interface ChatRoomPayload {
  userId: number;
  type: "private" | "group";
  name?: string;
}