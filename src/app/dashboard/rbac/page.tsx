"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useLayout } from "@/context/LayoutContext";
import { RoleAdmin } from "@/types";
import { Shield, Users, RefreshCw, ChevronRight } from "lucide-react";

export default function RbacPage() {
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const [roles, setRoles] = useState<RoleAdmin[]>([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Sync title with Layout Context on mount
  useEffect(() => {
    setHeaderTitle("Akses Kontrol (RBAC)");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch Roles list on mount
  useEffect(() => {
    async function fetchRoles() {
      try {
        setErrorMsg("");
        setIsLoadingRoles(true);
        const res = await api.get("/admin/roles");
        setRoles(res.data);
      } catch (err: any) {
        console.error("Failed to fetch roles:", err);
        setErrorMsg("Gagal memuat daftar Peran Pengguna. Pastikan Anda memiliki hak akses Super Admin.");
      } finally {
        setIsLoadingRoles(false);
      }
    }
    fetchRoles();
  }, []);

  return (
    <div className="space-y-6">
      
      {/* Page Header Description */}
      <div className="space-y-1">
        <h1 className="text-xl font-bold text-zinc-950 tracking-tight">Peran Pengguna</h1>
        <p className="text-xs text-zinc-500">
          Pilih salah satu peran pengguna di bawah untuk mengonfigurasi hak akses otorisasi (*permissions*).
        </p>
      </div>

      {/* Global Error Banner */}
      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-700">
          <Shield className="shrink-0 mt-0.5" size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Roles Grid List */}
      {isLoadingRoles ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-2 border border-zinc-200 bg-white rounded-lg shadow-sm">
          <RefreshCw size={28} className="text-zinc-400 animate-spin" />
          <span className="text-xs text-zinc-500">Memuat peran pengguna...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => (
            <div
              key={role.id}
              className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-zinc-300 transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="rounded-md bg-zinc-50 border border-zinc-100 p-2.5 text-zinc-950">
                    <Shield size={20} />
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded border bg-zinc-50 border-zinc-200 text-zinc-600">
                    {role.permissions_count} Izin Aktif
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-zinc-900">{role.name}</h3>
                  <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                    <Users size={12} />
                    {role.users_count} Pengguna Terdaftar
                  </p>
                </div>
              </div>

              {/* Redirect to detailed configuration page using router */}
              <button
                onClick={() => router.push(`/dashboard/rbac/${role.id}`)}
                className="w-full rounded-md border border-zinc-200 bg-zinc-50/50 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition flex items-center justify-center gap-1 cursor-pointer"
              >
                Kelola Hak Akses
                <ChevronRight size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
