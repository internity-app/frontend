import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { User, Role, Permission } from '@/types/Authentication/Auth';

export const ACCESS_TOKEN_KEY = 'internity_access_token';
export const ACCESS_TOKEN_EXPIRES_AT_KEY = 'internity_access_token_expires_at';

const readExpiresAt = (): number | null => {
  const raw = localStorage.getItem(ACCESS_TOKEN_EXPIRES_AT_KEY);
  const value = raw ? Number(raw) : NaN;
  return Number.isFinite(value) ? value : null;
};

/**
 * Store hanya menyimpan state sisi klien (token, user, RBAC helper).
 * Seluruh pemanggilan API refresh ada di `services/Authentication/session.service.ts`.
 */
export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null);
  const access_token = ref<string | null>(localStorage.getItem(ACCESS_TOKEN_KEY) || null);
  const access_token_expires_at = ref<number | null>(readExpiresAt());
  const pendingLegalDocuments = ref<{ id: number; type: 'terms_and_conditions' | 'privacy_policy' }[]>([]);

  const isAuthenticated = computed(() => !!access_token.value);

  /**
   * Simpan hasil login / refresh. `expiresIn` (detik) diubah menjadi waktu kedaluwarsa absolut
   * dan disimpan agar tetap diketahui setelah halaman dimuat ulang.
   */
  const setAuth = (token: string, userData?: User, expiresIn?: number) => {
    access_token.value = token;
    localStorage.setItem(ACCESS_TOKEN_KEY, token);

    if (expiresIn) {
      access_token_expires_at.value = Date.now() + expiresIn * 1000;
      localStorage.setItem(ACCESS_TOKEN_EXPIRES_AT_KEY, String(access_token_expires_at.value));
    }

    if (userData) {
      user.value = userData;
    }
  };

  const clearState = () => {
    user.value = null;
    access_token.value = null;
    access_token_expires_at.value = null;
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(ACCESS_TOKEN_EXPIRES_AT_KEY);
  };

  /**
   * Token akan kedaluwarsa dalam `marginMs` (atau sudah kedaluwarsa).
   * Jika waktu kedaluwarsa tidak diketahui, dianggap belum kedaluwarsa dan 401 ditangani interceptor.
   */
  const isTokenExpiringSoon = (marginMs: number) => {
    if (!access_token.value || access_token_expires_at.value === null) return false;
    return access_token_expires_at.value - Date.now() <= marginMs;
  };

  /**
   * Samakan state memori dengan localStorage (dipakai saat tab lain sudah memperbarui token).
   */
  const syncFromStorage = () => {
    access_token.value = localStorage.getItem(ACCESS_TOKEN_KEY) || null;
    access_token_expires_at.value = readExpiresAt();
    if (!access_token.value) {
      user.value = null;
    }
  };

  // Login / refresh / logout di tab lain tercermin ke tab ini
  window.addEventListener('storage', (event) => {
    if (event.key === ACCESS_TOKEN_KEY || event.key === ACCESS_TOKEN_EXPIRES_AT_KEY || event.key === null) {
      syncFromStorage();
    }
  });

  /**
   * RBAC Helpers
   */
  const hasRole = (roleName: string) => {
    if (!user.value?.roles) return false;
    return user.value.roles.some((r: Role | string) => {
      const name = typeof r === 'string' ? r : r.name;
      return name === roleName;
    });
  };

  const hasPermission = (permissionName: string) => {
    if (!user.value?.permissions) return false;
    return user.value.permissions.some((p: Permission | string) =>
      typeof p === 'string' ? p === permissionName : p.name === permissionName
    );
  };

  // Tipe peran (student|school|company|guardian|admin) dari UserResource::role_type.
  // Nama peran berbahasa Indonesia ("Admin Sekolah"), jadi tidak bisa dicocokkan dengan kata "school".
  const hasRoleType = (roleType: string) => {
    const target = roleType.toLowerCase();
    if (user.value?.role_type) return user.value.role_type.toLowerCase() === target;
    if (!user.value?.roles) return false;
    return user.value.roles.some((r: Role | string) => {
      const name = typeof r === 'string' ? r : r.name;
      return name?.toLowerCase().includes(target);
    });
  };

  // Mengikuti User::isPlatformSuperAdmin() di backend: tipe peran admin tanpa sekolah
  const isSuperAdmin = computed(() => user.value?.role_type === 'admin' && !user.value.school_id);

  // Area /dashboard/school hanya untuk tipe peran School, dengan pengecualian Admin.
  // Siswa, Orang Tua, dan Perusahaan memegang sebagian permission (mis. placements:read) untuk halaman mereka sendiri,
  // sehingga permission saja tidak cukup untuk menentukan akses ke halaman sekolah.
  const canAccessSchoolArea = computed(() => hasRoleType('School') || hasRoleType('Admin'));

  // Area /dashboard/company hanya untuk tipe peran Company, School, dan Admin. Siswa dan Orang Tua memegang sebagian
  // permission perusahaan (mis. mentor-allocations:read) hanya untuk kebutuhan filter halaman mereka sendiri.
  const canAccessCompanyArea = computed(() => hasRoleType('Company') || hasRoleType('School') || hasRoleType('Admin'));

  // Akun perusahaan: backend otomatis membatasi data ke perusahaan miliknya (AuthorizesCompanyAccess)
  const isCompanyUser = computed(() => user.value?.role_type === 'company');
  const companyId = computed(() => user.value?.profile?.company_id ?? null);
  // UserResource hanya mengirim profile.type 'school' bila user punya relasi schoolSupervisor
  const isSchoolSupervisor = computed(() => user.value?.profile?.type === 'school');

  return {
    user,
    access_token,
    access_token_expires_at,
    isAuthenticated,
    isSuperAdmin,
    canAccessSchoolArea,
    canAccessCompanyArea,
    isCompanyUser,
    companyId,
    isSchoolSupervisor,
    setAuth,
    clearState,
    isTokenExpiringSoon,
    syncFromStorage,
    hasRole,
    hasPermission,
    hasRoleType,
    pendingLegalDocuments,
  };
});
