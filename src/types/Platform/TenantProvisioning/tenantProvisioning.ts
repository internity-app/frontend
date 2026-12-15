import type { Company } from '@/types/School/Companies/company';

export interface ProvisionAdminPayload {
  username: string;
  full_name: string;
  email: string;
  password: string;
}

export interface ProvisionSchoolAdminPayload extends ProvisionAdminPayload {
  phone_number?: string | null;
}

export interface ProvisionCompanyAdminPayload extends ProvisionAdminPayload {
  position?: string | null;
}

export interface ProvisionSchoolPayload {
  name: string;
  npsn: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  geofence_radius?: number | null;
  timezone?: string;
  admin: ProvisionSchoolAdminPayload;
}

export interface ProvisionCompanyHeadquarterPayload {
  name: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  geofence_radius?: number | null;
}

export interface ProvisionCompanyPayload {
  name: string;
  email?: string | null;
  website?: string | null;
  description?: string | null;
  headquarter: ProvisionCompanyHeadquarterPayload;
  admin: ProvisionCompanyAdminPayload;
}

export interface ProvisionedSchool {
  id: number;
  npsn: string;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  geofence_radius: number | null;
  timezone: string | null;
  users_count?: number;
  companies_count?: number;
  admin_user: { id: number; username: string; full_name: string; email: string } | null;
  created_at: string;
  updated_at: string;
}

export type PlatformSchool = ProvisionedSchool;

export interface PlatformCompany extends Company {
  description?: string | null;
  branches_count?: number;
  partnerships_count?: number;
}

export type ProvisionedCompany = PlatformCompany;

export interface PlatformTenantFilters {
  page?: number;
  per_page?: number;
  search?: string;
}

export interface UpdatePlatformSchoolPayload {
  name: string;
  npsn: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  geofence_radius?: number | null;
  timezone?: string;
}

export interface UpdatePlatformCompanyPayload {
  name: string;
  email?: string | null;
  website?: string | null;
  description?: string | null;
}
