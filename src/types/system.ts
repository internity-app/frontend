import { User } from "./user";
import { Major } from "./school";
import { FileEntry } from "./common";

export interface AnnouncementAttachment {
  id?: number;
  file_path?: string;
  file_name?: string;
  original_name?: string;
  file_size?: number;
  file_url?: string;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  type?: string;
  target_type?: string;
  is_active?: boolean;
  published_at?: string;
  created_at?: string;
  updated_at?: string;
  created_by?: number;
  creator?: User | { id: number; full_name: string; email: string } | null;
  author?: User | null;
  target_major?: Major | null;
  majors?: Major[];
  attachments?: FileEntry[];
  attachment?: AnnouncementAttachment | FileEntry | string | null;
}
