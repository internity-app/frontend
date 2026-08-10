export interface ChatMember {
  id: number;
  full_name: string;
  role_type: string | null;
}

export interface ChatAttachment {
  id: number;
  file_path: string;
  file_name: string;
}

export interface ChatMessage {
  id: number;
  room_id: number;
  sender: ChatMember | null;
  sender_source: "web" | "mobile";
  message: string | null;
  attachment: ChatAttachment | null;
  read_at: string | null;
  created_at: string;
}

export interface ChatRoomLastMessage {
  id: number;
  message: string | null;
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
