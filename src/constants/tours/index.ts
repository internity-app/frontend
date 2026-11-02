import { LAYOUT_TOURS } from './layout';
import { PAGE_TOURS } from './pages';
import type { TourDefinition, TourRoleKey } from '@/types/Tour/tour';

/** Urutan prioritas peran utama; nama peran sama dengan `RolePermissionSeeder` di backend. */
const ROLE_PRIORITY: Array<{ key: TourRoleKey; name: string }> = [
  { key: 'hubin', name: 'Hubin' },
  { key: 'kaprog', name: 'Kaprog/Kaprodi' },
  { key: 'homeroom', name: 'Wali Kelas' },
  { key: 'schoolSupervisor', name: 'Pembimbing Sekolah' },
  { key: 'schoolAdmin', name: 'Admin Sekolah' },
  { key: 'principal', name: 'Kepala Sekolah' },
  { key: 'companyAdmin', name: 'Admin Perusahaan' },
  { key: 'companyMentor', name: 'Pembimbing Perusahaan' },
  { key: 'guardian', name: 'Orang Tua' },
  { key: 'student', name: 'Siswa' },
];

export const resolveTourRole = (roleNames: string[]): TourRoleKey | null =>
  ROLE_PRIORITY.find((role) => roleNames.includes(role.name))?.key ?? null;

export const findLayoutTour = (role: TourRoleKey): TourDefinition | undefined =>
  LAYOUT_TOURS.find((tour) => tour.roles.includes(role));

export const findPageTour = (role: TourRoleKey, routeName: string): TourDefinition | undefined =>
  PAGE_TOURS.find((tour) => tour.route === routeName && tour.roles.includes(role));
