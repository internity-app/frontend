import type { BadgeVariants } from '@/components/ui/badge';
import type { Major } from '../Majors/major';

export type AnnouncementType = 'vacancy' | 'announcement';
export type AnnouncementTargetType = 'all_school' | 'specific_majors';
export type AnnouncementStatus = 'published' | 'scheduled' | 'expired';

export const ANNOUNCEMENT_STATUS_VARIANTS: Record<AnnouncementStatus, BadgeVariants['variant']> = {
  published: 'success',
  scheduled: 'warning',
  expired: 'destructive',
};

export interface Attachment {
  id: number;
  file_path: string;
  file_name: string;
  mime_type?: string | null;
  file_size?: number;
}

export const ANNOUNCEMENT_MAX_ATTACHMENTS = 5;
export const ANNOUNCEMENT_MAX_ATTACHMENT_SIZE = 10240 * 1024;
export const ANNOUNCEMENT_ATTACHMENT_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx'];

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
  edited_after_publish_at: string | null;
  majors: Major[];
  attachments: Attachment[];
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
  attachments?: File[];
}
