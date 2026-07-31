"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, Role } from "@/types";
import { formatJoinedDate } from "@/lib/utils";
import { User as UserIcon, Mail, Phone, Calendar, Shield, BookOpen, Building } from "lucide-react";

interface SchoolUserDetailModalProps {
  user: User | null;
  onClose: () => void;
}

export default function SchoolUserDetailModal({ user, onClose }: SchoolUserDetailModalProps) {
  if (!user) return null;

  const roles = user.roles || [];
  const profile = (user as unknown as Record<string, unknown>).school_supervisor as Record<string, unknown> | undefined;

  return (
    <Modal
      isOpen={!!user}
      onClose={onClose}
      title="Detail Staf Sekolah"
      size="lg"
    >
      <div className="space-y-6">
        {/* User Basic Info Header */}
        <div className="flex items-center gap-4 border-b border-border pb-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xl">
            {user.full_name ? user.full_name.substring(0, 2).toUpperCase() : "ST"}
          </div>
          <div>
            <h3 className="text-lg font-bold text-navy">{user.full_name || "Tanpa Nama"}</h3>
            <p className="text-xs text-text-muted">@{user.username || "no_username"}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {roles.map((r: Role | string, idx: number) => {
                const name = typeof r === "string" ? r : r.name;
                return (
                  <Badge key={idx} variant="info">
                    {name}
                  </Badge>
                );
              })}
            </div>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1 rounded-[6px] border border-border p-3 bg-bg">
            <span className="text-text-muted flex items-center gap-1 font-medium uppercase tracking-wider">
              <Mail size={12} className="text-primary" /> Email
            </span>
            <span className="block font-semibold text-navy">{user.email || "-"}</span>
          </div>

          <div className="space-y-1 rounded-[6px] border border-border p-3 bg-bg">
            <span className="text-text-muted flex items-center gap-1 font-medium uppercase tracking-wider">
              <Phone size={12} className="text-primary" /> Telepon
            </span>
            <span className="block font-semibold text-navy">{user.phone_number || "-"}</span>
          </div>

          <div className="space-y-1 rounded-[6px] border border-border p-3 bg-bg">
            <span className="text-text-muted flex items-center gap-1 font-medium uppercase tracking-wider">
              <Shield size={12} className="text-primary" /> NIP / Nomor Pegawai
            </span>
            <span className="block font-semibold text-navy">
              {(profile?.nip as string) || (profile?.employee_number as string) || (user as unknown as Record<string, unknown>).nip as string || "-"}
            </span>
          </div>

          <div className="space-y-1 rounded-[6px] border border-border p-3 bg-bg">
            <span className="text-text-muted flex items-center gap-1 font-medium uppercase tracking-wider">
              <Calendar size={12} className="text-primary" /> Terdaftar Sejak
            </span>
            <span className="block font-semibold text-navy">
              {user.created_at ? formatJoinedDate(user.created_at) : "-"}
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
