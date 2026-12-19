import type { BadgeVariants } from '@/components/ui/badge';

export type PlatformAnnouncementType = 'maintenance' | 'incident' | 'announcement';
export type PlatformAnnouncementSeverity = 'info' | 'warning' | 'critical';

export const PLATFORM_ANNOUNCEMENT_SEVERITY_VARIANTS: Record<PlatformAnnouncementSeverity, BadgeVariants['variant']> = {
  info: 'secondary',
  warning: 'warning',
  critical: 'destructive',
};

export interface PlatformAnnouncementCreator {
  id: number;
  username: string;
  full_name: string;
}

export type PlatformAnnouncementStatus = 'active' | 'inactive' | 'expired';

export interface PlatformAnnouncement {
  id: number;
  title: string;
  message: string;
  type: PlatformAnnouncementType;
  severity: PlatformAnnouncementSeverity;
  is_blocking: boolean;
  is_active: boolean;
  status: PlatformAnnouncementStatus;
  action_url: string | null;
  action_label: string | null;
  starts_at: string | null;
  ends_at: string | null;
  creator: PlatformAnnouncementCreator | null;
  created_at: string;
  updated_at: string;
}

export interface ActivePlatformAnnouncement {
  id: number;
  title: string;
  message: string;
  type: PlatformAnnouncementType;
  severity: PlatformAnnouncementSeverity;
  is_blocking: boolean;
  is_blocking_for_user: boolean;
  action_url: string | null;
  action_label: string | null;
  starts_at: string | null;
  ends_at: string | null;
  is_read: boolean;
}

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

export interface BulkPlatformAnnouncementsPayload {
  announcement_ids: number[];
}

export interface UpdatePlatformAnnouncementPayload extends Partial<StorePlatformAnnouncementPayload> {}

export interface PlatformAnnouncementFilters {
  type?: PlatformAnnouncementType | '';
  severity?: PlatformAnnouncementSeverity | '';
  status?: PlatformAnnouncementStatus;
  is_blocking?: boolean | string;
  page?: number;
  per_page?: number;
}
