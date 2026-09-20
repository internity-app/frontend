"use client";

import { UserCheck, RefreshCw } from "lucide-react";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Guardian } from "@/types";
import { useGuardianStudentsQuery } from '@/hooks/queries/school/studentsQueries';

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

  const guardianName = guardian.full_name || "Wali Murid";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Daftar Anak / Siswa Bimbingan (${guardianName})`}
      size="lg"
    >
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-8 text-center text-slate-500 space-y-2">
            <RefreshCw size={24} className="animate-spin mx-auto text-teal-internity" />
            <p className="text-xs font-semibold">Memuat daftar siswa...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="p-8 text-center text-slate-500 italic text-sm rounded-md border border-slate-200 bg-slate-50">
            Belum ada data siswa terhubung dengan wali murid ini.
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {students.map((student) => {
              const name = student.full_name || "Siswa #" + student.id;
              const className = student.class?.name || "-";

              return (
                <div
                  key={student.id}
                  className="rounded-md border border-slate-200 bg-white p-3.5 flex items-center justify-between gap-4 shadow-2xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded bg-teal-internity/10 p-2.5 text-teal-internity">
                      <UserCheck size={20} />
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-bold text-navy-internity">{name}</h4>
                      <p className="text-xs text-slate-500">
                        NIS: <span className="font-mono font-bold text-navy-internity">{student.student_number}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="block text-xs font-semibold text-teal-internity">{className}</span>
                    <Badge variant={student.status === "Active" ? "success" : "neutral"}>
                      {student.status || "Aktif"}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-slate-200">
          <Button variant="ghost" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}
