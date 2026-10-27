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

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null);
  const access_token = ref<string | null>(localStorage.getItem(ACCESS_TOKEN_KEY) || null);
  const access_token_expires_at = ref<number | null>(readExpiresAt());
  const pendingLegalDocuments = ref<{ id: number; type: 'terms_and_conditions' | 'privacy_policy' }[]>([]);

  const isAuthenticated = computed(() => !!access_token.value);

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

  const isTokenExpiringSoon = (marginMs: number) => {
    if (!access_token.value || access_token_expires_at.value === null) return false;
    return access_token_expires_at.value - Date.now() <= marginMs;
  };

  const syncFromStorage = () => {
    access_token.value = localStorage.getItem(ACCESS_TOKEN_KEY) || null;
    access_token_expires_at.value = readExpiresAt();
    if (!access_token.value) {
      user.value = null;
    }
  };

  window.addEventListener('storage', (event) => {
    if (event.key === ACCESS_TOKEN_KEY || event.key === ACCESS_TOKEN_EXPIRES_AT_KEY || event.key === null) {
      syncFromStorage();
    }
  });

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

  /**
   * Tipe peran (student|school|company|guardian|admin) berasal dari UserResource::role_type.
   * Nama peran berbahasa Indonesia ("Admin Sekolah"), jadi tidak bisa dicocokkan dengan kata "school".
   */
  const hasRoleType = (roleType: string) => {
    const target = roleType.toLowerCase();
    // Backend mengenali wali dari profil wali (GuardianPairingController), bukan dari role pertama akun.
    if (target === 'guardian' && user.value?.profile?.type === 'guardian') return true;
    if (user.value?.role_type) return user.value.role_type.toLowerCase() === target;
    if (!user.value?.roles) return false;
    return user.value.roles.some((r: Role | string) => {
      const name = typeof r === 'string' ? r : r.name;
      return name?.toLowerCase().includes(target);
    });
  };

  const isSuperAdmin = computed(() => user.value?.role_type === 'admin' && hasRole('Super Admin'));

  const isCompanyUser = computed(() => user.value?.role_type === 'company');
  const companyId = computed(() => user.value?.profile?.company_id ?? null);
  const isSchoolSupervisor = computed(() => user.value?.profile?.type === 'school');

  return {
    user,
    access_token,
    access_token_expires_at,
    isAuthenticated,
    isSuperAdmin,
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
