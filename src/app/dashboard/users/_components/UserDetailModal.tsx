import React from "react";
import Image from "next/image";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, Role } from "@/types";

interface UserDetailModalProps {
  user: User | null;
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
    <Modal
      isOpen={!!user}
      onClose={onClose}
      title="Detail Pengguna Sistem"
      size="lg"
    >
      <div className="space-y-4">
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
            <span className="mt-0.5 block">
              {user.is_active ? (
                <Badge variant="success">Aktif</Badge>
              ) : (
                <Badge variant="neutral">Nonaktif</Badge>
              )}
            </span>
          </div>
          <div>
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Terdaftar</span>
            <span className="font-semibold text-zinc-800">{formatJoinedDate(user.created_at)}</span>
          </div>
          <div className="col-span-2">
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Daftar Peran (Roles)</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {user.roles?.map((r: Role | string) => {
                const rName = typeof r === "string" ? r : r.name;
                return (
                  <span key={rName} className="inline-flex items-center rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs font-bold text-zinc-700">
                    {rName}
                  </span>
                );
              }) || "-"}
            </div>
          </div>

          {user.profile && (() => {
            const prof = user.profile as Record<string, unknown>;
            const clsObj = prof.class as Record<string, unknown> | undefined;
            const majObj = prof.major as Record<string, unknown> | undefined;
            return (
              <div className="col-span-2 border-t border-zinc-100 pt-3.5 mt-1 space-y-3">
                <span className="block text-xs font-bold text-zinc-500 uppercase tracking-wider">Informasi Profil Sekolah ({String(prof.type ?? "")})</span>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {Boolean(prof.nis) && (
                    <div>
                      <span className="block text-xs font-bold text-zinc-400">NIS</span>
                      <span className="font-semibold text-zinc-800 font-mono">{String(prof.nis)}</span>
                    </div>
                  )}
                  {Boolean(prof.nip) && (
                    <div>
                      <span className="block text-xs font-bold text-zinc-400">NIP</span>
                      <span className="font-semibold text-zinc-800 font-mono">{String(prof.nip)}</span>
                    </div>
                  )}
                  {Boolean(clsObj?.name) && (
                    <div>
                      <span className="block text-xs font-bold text-zinc-400">Kelas</span>
                      <span className="font-semibold text-zinc-800">{String(clsObj?.name)}</span>
                    </div>
                  )}
                  {Boolean(majObj?.name) && (
                    <div>
                      <span className="block text-xs font-bold text-zinc-400">Jurusan</span>
                      <span className="font-semibold text-zinc-800">{String(majObj?.name)}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        <div className="pt-4 border-t border-zinc-100 flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
          >
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}
