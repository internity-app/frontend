import { useAuthStore } from '@/lib/stores/auth';
import type { Role } from '@/types/System/Roles/role';

type RoleScope = Pick<Role, 'role_type' | 'school_id'>;

export const useRoleAccess = () => {
  const authStore = useAuthStore();

  const isPlatformAdmin = () => authStore.user?.role_type === 'admin' && authStore.user?.school_id == null;
  const isOwnSchoolRole = (role: RoleScope) => role.school_id !== null && role.school_id === authStore.user?.school_id;

  const canSyncRole = (role: RoleScope) => role.role_type !== 'admin' && (isPlatformAdmin() || isOwnSchoolRole(role)
    || (role.school_id === null && (role.role_type === 'school' || role.role_type === 'student')));

  const canDeleteRole = (role: RoleScope) => role.role_type !== 'admin' && (isPlatformAdmin() || isOwnSchoolRole(role));

  return { canSyncRole, canDeleteRole };
};
