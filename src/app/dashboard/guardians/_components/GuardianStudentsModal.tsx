"use client";

import { UserCheck, RefreshCw } from "lucide-react";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Guardian } from "@/types";
import { useGuardianStudentsQuery } from "@/hooks/queries/useGuardianQueries";

interface GuardianStudentsModalProps {
  guardian: Guardian | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function GuardianStudentsModal({
  guardian,
  isOpen,
  onClose,
}: GuardianStudentsModalProps) {
  const guardianId = isOpen ? guardian?.id || null : null;
  const { data: students = [], isLoading } = useGuardianStudentsQuery(guardianId);

  if (!guardian) return null;

  const guardianName = guardian.full_name || guardian.user?.full_name || "Wali Murid";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Daftar Anak / Siswa Bimbingan (${guardianName})`}
      size="lg"
    >
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-8 text-center text-text-muted space-y-2">
            <RefreshCw size={24} className="animate-spin mx-auto text-teal" />
            <p className="text-xs font-semibold">Memuat daftar siswa...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="p-8 text-center text-text-muted italic text-sm rounded-md border border-border bg-bg">
            Belum ada data siswa terhubung dengan wali murid ini.
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {students.map((student) => {
              const name = student.full_name || student.user?.full_name || "Siswa #" + student.id;
              const email = student.email || student.user?.email || "-";
              const className = student.class?.name || "-";

              return (
                <div
                  key={student.id}
                  className="rounded-md border border-border bg-white p-3.5 flex items-center justify-between gap-4 shadow-2xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded bg-teal/10 p-2.5 text-teal">
                      <UserCheck size={20} />
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-bold text-navy">{name}</h4>
                      <p className="text-xs text-text-muted">
                        NIS: <span className="font-mono font-bold text-navy">{student.student_number}</span> | <span className="font-mono">{email}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="block text-xs font-semibold text-teal">{className}</span>
                    <Badge variant={student.status === "Active" ? "success" : "neutral"}>
                      {student.status || "Aktif"}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-border">
          <Button variant="ghost" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}
