import type { User } from '@/types/Authentication/Auth';

export type PlatformAnnouncementType = 'maintenance' | 'incident' | 'announcement';
export type PlatformAnnouncementSeverity = 'info' | 'warning' | 'critical';

export interface PlatformAnnouncement {
  id: number;
  title: string;
  message: string;
  type: PlatformAnnouncementType;
  severity: PlatformAnnouncementSeverity;
  is_blocking: boolean;
  is_active: boolean;
  action_url?: string;
  action_label?: string;
  starts_at?: string;
  ends_at?: string;
  created_by_user_id: number;
  created_at: string;
  updated_at: string;
  creator?: User;
}

// ActivePlatformAnnouncementResource (GET platform/announcements/active). `null` bila tidak ada pengumuman aktif.
export interface ActivePlatformAnnouncement {
  id: number;
  title: string;
  message: string;
  type: PlatformAnnouncementType;
  severity: PlatformAnnouncementSeverity;
  is_blocking: boolean;
  action_url: string | null;
  action_label: string | null;
  starts_at: string | null;
  ends_at: string | null;
  is_read: boolean;
}

// Respons berbentuk resource (`{ data }`) saat ada pengumuman, atau amplop standar dengan `data: null` saat kosong
export interface ActivePlatformAnnouncementResponse {
  data: ActivePlatformAnnouncement | null;
  message?: string;
}

export interface StorePlatformAnnouncementPayload {
  title: string;
  message: string;
  type: PlatformAnnouncementType;
  severity: PlatformAnnouncementSeverity;
  is_blocking: boolean;
  is_active: boolean;
  action_url?: string | null;
  action_label?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
}

export interface UpdatePlatformAnnouncementPayload extends Partial<StorePlatformAnnouncementPayload> {}

export interface PlatformAnnouncementFilters {
  type?: PlatformAnnouncementType | '';
  severity?: PlatformAnnouncementSeverity | '';
  is_active?: boolean | string;
  is_blocking?: boolean | string;
  page?: number;
  per_page?: number;
}
