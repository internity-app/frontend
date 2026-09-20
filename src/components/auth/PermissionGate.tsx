"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import { ROLE_IDS } from "@/constants/roles";
import { Loader2 } from "lucide-react";

interface PermissionGateProps {
  canAccess?: boolean;
  permission?: string;
  role?: string;
  roleType?: string;
  redirectTo?: string;
  children: React.ReactNode;
}

export default function PermissionGate({
  canAccess,
  permission,
  role,
  roleType,
  redirectTo,
  children,
}: PermissionGateProps) {
  const { isLoading, hasPermission, hasRole, hasRoleType } = useAuthStore();
  useAuthStore((state) => state.user);
  useAuthStore((state) => state.roleMap);
  const router = useRouter();

  const isSuperAdmin = hasRole(ROLE_IDS.SUPER_ADMIN);

  let isAllowed = true;

  if (canAccess !== undefined) {
    isAllowed = canAccess;
  } else {
    if (isSuperAdmin) {
      isAllowed = true;
    } else {
      let checksCount = 0;
      let matchesCount = 0;

      if (permission) {
        checksCount++;
        if (hasPermission(permission)) matchesCount++;
      }
      if (role) {
        checksCount++;
        if (hasRole(role)) matchesCount++;
      }
      if (roleType) {
        checksCount++;
        if (hasRoleType(roleType)) matchesCount++;
      }

      if (checksCount > 0 && matchesCount === 0) {
        isAllowed = false;
      }
    }
  }

  useEffect(() => {
    if (!isLoading && !isAllowed && redirectTo) {
      router.push(redirectTo);
    }
  }, [isLoading, isAllowed, redirectTo, router]);

  if (isLoading) {
    if (redirectTo) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-50 font-sans gap-2 text-slate-500">
          <Loader2 className="animate-spin text-navy-internity" size={24} />
          <span className="text-xs">Memvalidasi akses...</span>
        </div>
      );
    }
    return null;
  }

  if (!isAllowed) return null;

  return <>{children}</>;
}
