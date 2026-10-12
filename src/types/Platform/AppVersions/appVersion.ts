export type AppVersionPlatform = 'Android' | 'iOS' | 'Web';

export const APP_VERSION_PLATFORM_OPTIONS: AppVersionPlatform[] = ['Android', 'iOS', 'Web'];

export const APP_VERSION_PLATFORM_LABELS: Record<AppVersionPlatform, string> = {
  Android: 'Android',
  iOS: 'iOS',
  Web: 'Web',
};

export interface AppVersion {
  id: number;
  platform: AppVersionPlatform;
  version: string;
  build_number: number;
  min_supported_build_number: number;
  title: string;
  changelog: string[];
  download_url: string;
  blacklisted_build_numbers: number[];
  is_force_update: boolean;
  is_active: boolean;
  released_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface AppVersionFilters {
  page?: number;
  per_page?: number;
  platform?: AppVersionPlatform;
  is_active?: boolean;
}

export interface AppVersionPayload {
  platform: AppVersionPlatform;
  version: string;
  build_number: number;
  min_supported_build_number: number;
  title: string;
  changelog: string[];
  download_url: string;
  blacklisted_build_numbers?: number[] | null;
  is_force_update?: boolean;
  is_active?: boolean;
  released_at?: string | null;
}

/**
 * Platform, versi, dan build number tidak dapat diubah setelah dibuat.
 */
export interface UpdateAppVersionPayload {
  title?: string;
  changelog?: string[];
  download_url?: string;
  blacklisted_build_numbers?: number[] | null;
  is_force_update?: boolean;
  is_active?: boolean;
}

export interface AppVersionChangelogItem {
  version: string;
  build_number: number;
  platform: AppVersionPlatform;
  title: string;
  changelog: string[];
  download_url: string;
  released_at: string | null;
}

export interface AppVersionChangelogParams {
  platform?: AppVersionPlatform;
}

export interface AppVersionCheckParams {
  platform: AppVersionPlatform;
  build_number: number;
}

export interface AppVersionCheckResult {
  update_available: boolean;
  is_force_update: boolean;
  is_blacklisted: boolean;
  latest_version: string | null;
  latest_build_number: number;
  title: string | null;
  changelog: string[];
  download_url: string | null;
  released_at: string | null;
}
