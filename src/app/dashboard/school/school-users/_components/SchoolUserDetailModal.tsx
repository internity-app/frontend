"use client";

import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User } from "@/types";
import { Loader2, Mail, Phone, Shield } from "lucide-react";
import { useSchoolUserDetailQuery } from "@/hooks/queries/useSchoolUserQueries";

interface SchoolUserDetailModalProps {
  userId: number | null;
  onClose: () => void;
}

export default function SchoolUserDetailModal({ userId, onClose }: SchoolUserDetailModalProps) {
  const { data: user, isLoading } = useSchoolUserDetailQuery(userId, !!userId);

  if (!userId) return null;

  if (isLoading) {
    return (
      <Modal isOpen={!!userId} onClose={onClose} title="Detail Staf Sekolah" size="lg">
        <div className="flex items-center justify-center p-8">
          <Loader2 className="animate-spin text-teal h-8 w-8" />
        </div>
      </Modal>
    );
  }

  if (!user) return null;

  const roles = user.roles || [];
  const nip = (user.profile?.nip as string) || "";

  return (
    <Modal
      isOpen={!!userId}
      onClose={onClose}
      title="Detail Staf Sekolah"
      size="lg"
    >
      <div className="space-y-6">
        {/* User Basic Info Header */}
        <div className="flex items-center gap-4 border-b border-border pb-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-teal/10 text-teal font-bold text-xl">
            {user.full_name ? user.full_name.substring(0, 2).toUpperCase() : "ST"}
          </div>
          <div>
            <h3 className="text-lg font-bold text-navy">{user.full_name || "Tanpa Nama"}</h3>
            <p className="text-xs font-mono text-text-muted">@{user.username || "no_username"}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {roles.map((rName: string, idx: number) => {
                return (
                  <Badge key={idx} variant="info">
                    {rName}
                  </Badge>
                );
              })}
            </div>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1 rounded-md border border-border p-3 bg-bg">
            <span className="text-text-muted flex items-center gap-1 font-medium uppercase tracking-wider">
              <Mail size={12} className="text-teal" /> Email
            </span>
            <span className="block font-semibold font-mono text-navy">{user.email || "-"}</span>
          </div>

          <div className="space-y-1 rounded-md border border-border p-3 bg-bg">
            <span className="text-text-muted flex items-center gap-1 font-medium uppercase tracking-wider">
              <Phone size={12} className="text-teal" /> Telepon
            </span>
            <span className="block font-semibold font-mono text-navy">{user.phone_number || "-"}</span>
          </div>

          <div className="space-y-1 rounded-md border border-border p-3 bg-bg">
            <span className="text-text-muted flex items-center gap-1 font-medium uppercase tracking-wider">
              <Shield size={12} className="text-teal" /> NIP / Nomor Pegawai
            </span>
            <span className="block font-semibold font-mono text-navy">
              {nip || "-"}
            </span>
          </div>


        </div>

        {/* Footer Actions */}
        <div className="flex justify-end pt-2 border-t border-border">
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}
