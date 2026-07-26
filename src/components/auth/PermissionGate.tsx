"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Loader2 } from "lucide-react";

interface PermissionGateProps {
  canAccess: boolean;
  redirectTo?: string;
  children: React.ReactNode;
}

export default function PermissionGate({ canAccess, redirectTo = "/dashboard", children }: PermissionGateProps) {
  const { isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !canAccess) {
      router.push(redirectTo);
    }
  }, [isLoading, canAccess, redirectTo, router]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-zinc-50 font-sans gap-2 text-zinc-500">
        <Loader2 className="animate-spin text-zinc-950" size={24} />
        <span className="text-xs">Memvalidasi akses...</span>
      </div>
    );
  }

  if (!canAccess) return null;

  return <>{children}</>;
}
