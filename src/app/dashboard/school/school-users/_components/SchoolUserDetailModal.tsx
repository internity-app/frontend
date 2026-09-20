"use client";

import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Loader2, Mail, Phone, Shield } from "lucide-react";
import { useSchoolUserDetailQuery } from "@/hooks/queries/school/schoolUsersQueries";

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
          <Loader2 className="animate-spin text-teal-internity h-8 w-8" />
        </div>
      </Modal>
    );
  }

  if (!user) return null;

  const roles = user.roles;
  const nip = user.profile?.nip;

  return (
    <Modal
      isOpen={!!userId}
      onClose={onClose}
      title="Detail Staf Sekolah"
      size="lg"
    >
      <div className="space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-200 pb-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-teal-internity/10 text-teal-internity font-bold text-xl">
            {user.full_name.substring(0, 2).toUpperCase()}
          </div>
          <div>
            <h3 className="text-lg font-bold text-navy-internity">{user.full_name}</h3>
            <p className="text-xs font-mono text-slate-500">@{user.username}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {roles.map((rObj, idx: number) => {
                const rName = typeof rObj === "string" ? rObj : rObj.name;
                return (
                  <Badge key={idx} variant="info">
                    {rName}
                  </Badge>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1 rounded-md border border-slate-200 p-3 bg-slate-50">
            <span className="text-slate-500 flex items-center gap-1 font-medium uppercase tracking-wider">
              <Mail size={12} className="text-teal-internity" /> Email
            </span>
            <span className="block font-semibold font-mono text-navy-internity">{user.email}</span>
          </div>

          <div className="space-y-1 rounded-md border border-slate-200 p-3 bg-slate-50">
            <span className="text-slate-500 flex items-center gap-1 font-medium uppercase tracking-wider">
              <Phone size={12} className="text-teal-internity" /> Telepon
            </span>
            <span className="block font-semibold font-mono text-navy-internity">{user.phone_number}</span>
          </div>

          <div className="space-y-1 rounded-md border border-slate-200 p-3 bg-slate-50">
            <span className="text-slate-500 flex items-center gap-1 font-medium uppercase tracking-wider">
              <Shield size={12} className="text-teal-internity" /> NIP
            </span>
            <span className="block font-semibold font-mono text-navy-internity">
              {nip}
            </span>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-200">
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}
