"use client";

import React from "react";
import Image from "next/image";
import { X } from "lucide-react";

interface UserDetailModalProps {
  user: any;
  onClose: () => void;
}

export default function UserDetailModal({ user, onClose }: UserDetailModalProps) {
  if (!user) return null;

  const getInitials = (name: string) => {
    if (!name) return "U";
    const parts = name.trim().split(" ");
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const formatJoinedDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white rounded-lg border border-zinc-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 bg-zinc-50">
          <h2 className="text-base font-bold text-zinc-950">Detail Pengguna Sistem</h2>
          <button 
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-800 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="flex items-center gap-4 border-b border-zinc-100 pb-4">
            {user.avatar ? (
              <Image src={user.avatar} alt={user.full_name} unoptimized width={64} height={64} className="h-16 w-16 rounded-full border border-zinc-200 object-cover" />
            ) : (
              <div className="h-16 w-16 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-700 flex items-center justify-center font-bold text-lg select-none">
                {getInitials(user.full_name)}
              </div>
            )}
            <div>
              <h3 className="text-lg font-bold text-zinc-950">{user.full_name}</h3>
              <span className="text-sm text-zinc-500 font-mono">@{user.username}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-sm">
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Email</span>
              <span className="font-semibold text-zinc-800 font-mono truncate block" title={user.email}>{user.email}</span>
            </div>
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Nomor Telepon</span>
              <span className="font-semibold text-zinc-800">{user.phone_number || "-"}</span>
            </div>
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Status Akun</span>
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 mt-0.5 text-xs font-bold border ${
                user.is_active 
                  ? "bg-emerald-100/60 text-emerald-800 border-emerald-200" 
                  : "bg-zinc-100 text-zinc-500 border-zinc-200"
              }`}>
                {user.is_active ? "Aktif" : "Nonaktif"}
              </span>
            </div>
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Terdaftar</span>
              <span className="font-semibold text-zinc-800">{formatJoinedDate(user.created_at)}</span>
            </div>
            <div className="col-span-2">
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Daftar Peran (Roles)</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {user.roles?.map((rName: string) => (
                  <span key={rName} className="inline-flex items-center rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs font-bold text-zinc-700">
                    {rName}
                  </span>
                )) || "-"}
              </div>
            </div>

            {user.profile && (
              <div className="col-span-2 border-t border-zinc-100 pt-3.5 mt-1 space-y-3">
                <span className="block text-xs font-bold text-zinc-500 uppercase tracking-wider">Informasi Profil Sekolah ({user.profile.type})</span>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {user.profile.nis && (
                    <div>
                      <span className="block text-xs font-bold text-zinc-400">NIS</span>
                      <span className="font-semibold text-zinc-800 font-mono">{user.profile.nis}</span>
                    </div>
                  )}
                  {user.profile.nip && (
                    <div>
                      <span className="block text-xs font-bold text-zinc-400">NIP</span>
                      <span className="font-semibold text-zinc-800 font-mono">{user.profile.nip}</span>
                    </div>
                  )}
                  {user.profile.class?.name && (
                    <div>
                      <span className="block text-xs font-bold text-zinc-400">Kelas</span>
                      <span className="font-semibold text-zinc-800">{user.profile.class.name}</span>
                    </div>
                  )}
                  {user.profile.major?.name && (
                    <div>
                      <span className="block text-xs font-bold text-zinc-400">Jurusan</span>
                      <span className="font-semibold text-zinc-800">{user.profile.major.name}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-zinc-100 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-bold text-sm rounded-lg transition cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
