import { ChatMember } from "./chatRoom";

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
  updated_at: string;
  is_edited: boolean;
}

export interface ChatMessagePayload {
  roomId: number | string;
  message?: string;
  attachment?: File;
}