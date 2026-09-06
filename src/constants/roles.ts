/**
 * Role ID constants matching database seeders (Database\Seeders\Master\System\RoleSeeder)
 */
export const ROLE_IDS = {
  SUPER_ADMIN: 1,
  KEPALA_SEKOLAH: 2,
  HUBIN: 3,
  KAPROG: 4,
  WALI_KELAS: 5,
  PEMBIMBING_SEKOLAH: 6,
  ADMIN_PERUSAHAAN: 7,
  PEMBIMBING_PERUSAHAAN: 8,
  ORANG_TUA: 9,
  SISWA: 10,
} as const;

export type RoleId = (typeof ROLE_IDS)[keyof typeof ROLE_IDS];

export const ROLE_NAMES: Record<RoleId, string> = {
  [ROLE_IDS.SUPER_ADMIN]: "Super Admin",
  [ROLE_IDS.KEPALA_SEKOLAH]: "Kepala Sekolah",
  [ROLE_IDS.HUBIN]: "Hubin",
  [ROLE_IDS.KAPROG]: "Kaprog/Kaprodi",
  [ROLE_IDS.WALI_KELAS]: "Wali Kelas",
  [ROLE_IDS.PEMBIMBING_SEKOLAH]: "Pembimbing Sekolah",
  [ROLE_IDS.ADMIN_PERUSAHAAN]: "Admin Perusahaan",
  [ROLE_IDS.PEMBIMBING_PERUSAHAAN]: "Pembimbing Perusahaan",
  [ROLE_IDS.ORANG_TUA]: "Orang Tua",
  [ROLE_IDS.SISWA]: "Siswa",
} as const;
