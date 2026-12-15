import { useAuthStore } from '@/lib/stores/auth';
import type { Role } from '@/types/System/Roles/role';

type RoleScope = Pick<Role, 'role_type'>;

export const useRoleAccess = () => {
  const authStore = useAuthStore();

  const isPlatformAdmin = () => authStore.isSuperAdmin;
  const isSchoolManageableRole = (role: RoleScope) => role.role_type === 'school' || role.role_type === 'student';

  const canSyncRole = (role: RoleScope) => role.role_type !== 'admin' && (isPlatformAdmin() || isSchoolManageableRole(role));

  const canDeleteRole = (role: RoleScope) => role.role_type !== 'admin' && (isPlatformAdmin() || isSchoolManageableRole(role));

  return { canSyncRole, canDeleteRole };
};
