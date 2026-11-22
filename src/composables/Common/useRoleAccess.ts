import { useAuthStore } from '@/lib/stores/auth';
import type { Role } from '@/types/System/Roles/role';

export const useRoleAccess = () => {
  const authStore = useAuthStore();

  const canManageRole = (role: Pick<Role, 'role_type'>) => !authStore.hasRoleType('School') || role.role_type === 'school';

  return { canManageRole };
};
