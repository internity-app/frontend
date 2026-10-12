import type { Major } from '../Majors/major';

export type AnnouncementType = 'vacancy' | 'announcement';
export type AnnouncementTargetType = 'all_school' | 'specific_majors';
export type AnnouncementStatus = 'published' | 'scheduled' | 'expired' | 'draft';

export interface Attachment {
  id: number;
  file_path: string;
  file_name: string;
  file_size?: number;
}

export interface Creator {
  id: number;
  full_name: string;
  email: string;
  avatar: string | null;
  role_name: string | null;
  role_types: string[];
}

export interface SchoolAnnouncement {
  id: number;
  title: string;
  content: string;
  type: AnnouncementType;
  target_type: AnnouncementTargetType;
  status?: AnnouncementStatus;
  published_at: string | null;
  expires_at: string | null;
  majors: Major[];
  attachment: Attachment | null;
  creator: Creator | null;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementPayload {
  title: string;
  content: string;
  type: AnnouncementType;
  target_type: AnnouncementTargetType;
  published_at?: string | null;
  expires_at?: string | null;
  major_ids?: number[];
  attachment_file?: File | null;
}
