"use client";

import React, { useState } from "react";
import { AppFeedback, AppFeedbackStatus } from "@/types";
import { useUpdateAppFeedbackStatusMutation } from "@/hooks/mutations/system/appFeedbackMutations";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import { Save } from "lucide-react";

interface UpdateFeedbackStatusModalProps {
  feedback: AppFeedback | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const STATUS_OPTIONS = [
  { value: "pending", label: "Menunggu (Pending)" },
  { value: "in_investigation", label: "Sedang Diinvestigasi (In Investigation)" },
  { value: "resolved", label: "Selesai Ditangani (Resolved)" },
  { value: "rejected", label: "Ditolak / Tidak Relevan (Rejected)" },
];

export default function UpdateFeedbackStatusModal({
  feedback,
  isOpen,
  onClose,
  onSuccess,
}: UpdateFeedbackStatusModalProps) {
  const [status, setStatus] = useState<AppFeedbackStatus>("pending");
  const [adminNotes, setAdminNotes] = useState<string>("");
  const [prevFeedbackId, setPrevFeedbackId] = useState<number | null>(null);

  if (feedback && feedback.id !== prevFeedbackId) {
    setPrevFeedbackId(feedback.id);
    setStatus(feedback.status);
    setAdminNotes(feedback.admin_notes || "");
  }

  const updateStatusMutation = useUpdateAppFeedbackStatusMutation(
    feedback?.id || 0,
    () => {
      if (onSuccess) onSuccess();
      onClose();
    }
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback) return;

    await updateStatusMutation.mutateAsync({
      status,
      admin_notes: adminNotes.trim() ? adminNotes.trim() : null,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Perbarui Status Penanganan"
      size="md"
    >
      {feedback && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
            <p className="text-xs text-slate-500">Masukan ID: #{feedback.id}</p>
            <p className="text-sm font-semibold text-navy-internity">
              {feedback.title || feedback.description.slice(0, 60) + "..."}
            </p>
            <p className="text-xs text-slate-500">
              Pelapor: {feedback.user?.full_name || "Anonim"} ({feedback.client_type.toUpperCase()})
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Status Penanganan *
            </label>
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value as AppFeedbackStatus)}
              options={STATUS_OPTIONS}
            />
          </div>

          <div>
            <Textarea
              label="Catatan Admin / Perkembangan Penanganan"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Tambahkan catatan tindak lanjut, solusi bug, atau alasan penolakan..."
              rows={4}
              maxLength={2000}
            />
            <p className="text-[11px] text-slate-500 text-right mt-1">
              {adminNotes.length}/2000 karakter
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              
              onClick={onClose}
              disabled={updateStatusMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="teal-internity"
              
              isLoading={updateStatusMutation.isPending}
              disabled={updateStatusMutation.isPending}
            >
                  <Save size={14} /> Simpan Perubahan
                </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
