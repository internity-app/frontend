"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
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
  redirectTo = "/dashboard",
  children,
}: PermissionGateProps) {
  const { isLoading, hasPermission, hasRole, hasRoleType } = useAuth();
  const router = useRouter();

  // Determine access rights
  let isAllowed = true;

  if (canAccess !== undefined) {
    isAllowed = canAccess;
  } else {
    if (permission && !hasPermission(permission)) isAllowed = false;
    if (role && !hasRole(role)) isAllowed = false;
    if (roleType && !hasRoleType(roleType)) isAllowed = false;
  }

  useEffect(() => {
    if (!isLoading && !isAllowed) {
      router.push(redirectTo);
    }
  }, [isLoading, isAllowed, redirectTo, router]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-zinc-50 font-sans gap-2 text-zinc-500">
        <Loader2 className="animate-spin text-zinc-950" size={24} />
        <span className="text-xs">Memvalidasi akses...</span>
      </div>
    );
  }

  if (!isAllowed) return null;

  return <>{children}</>;
}
