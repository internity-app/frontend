import { useAuthStore } from '@/stores/auth';
import type { Role } from '@/types/System/Roles/role';

/** Pengguna sekolah hanya boleh mengubah dan menghapus peran bertipe school. */
export const useRoleAccess = () => {
  const authStore = useAuthStore();

  const canManageRole = (role: Pick<Role, 'role_type'>) => !authStore.hasRoleType('School') || role.role_type === 'school';

  return { canManageRole };
};
