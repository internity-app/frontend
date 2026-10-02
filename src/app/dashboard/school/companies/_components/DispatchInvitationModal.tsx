"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Send, Save } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useSchoolProfileQuery } from "@/hooks/queries/school/profileQueries";
import { useDispatchSchoolCompanyInvitationsMutation } from "@/hooks/mutations/company/companyInvitationsMutations";
import { ROLE_IDS } from "@/constants/roles";

interface DispatchInvitationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function DispatchInvitationModal({ isOpen, onClose, onSuccess }: DispatchInvitationModalProps) {
  const dispatchMutation = useDispatchSchoolCompanyInvitationsMutation();

  const { hasRole } = useAuthStore();
  const isSuperAdmin = hasRole(ROLE_IDS.SUPER_ADMIN);

  const { data: profileResponse } = useSchoolProfileQuery({
    enabled: isSuperAdmin && isOpen
  });
  const schoolProfile = profileResponse;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSuperAdmin && !schoolProfile?.id) {
      return; // Ensure school profile is loaded
    }

    try {
      await dispatchMutation.mutateAsync({
        schoolId: isSuperAdmin ? schoolProfile?.id : undefined
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Kirim Undangan Perusahaan"
      size="md"
      isSubmitting={dispatchMutation.isPending}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
          <h4 className="text-sm font-bold text-navy-internity flex items-center gap-2 mb-2">
            <Send size={16} className="text-teal-internity" />
            Kirim Seluruh Undangan Tertunda
          </h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Aksi ini akan mengirimkan email undangan secara massal kepada semua perusahaan yang status undangannya masih &quot;Menunggu&quot; (Pending).
          </p>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <Button variant="outline" type="button" onClick={onClose} disabled={dispatchMutation.isPending}>
            Batal
          </Button>
          <Button
            type="submit"
            variant="teal-internity"
            isLoading={dispatchMutation.isPending}
            disabled={isSuperAdmin && !schoolProfile?.id}
            className="gap-2"
          >
            <Save size={14} />
            Kirim Sekarang
          </Button>
        </div>
      </form>
    </Modal>
  );
}

