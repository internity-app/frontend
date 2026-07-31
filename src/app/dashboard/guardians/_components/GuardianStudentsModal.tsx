"use client";

import React, { useState, useEffect } from "react";
import { Users, UserCheck, RefreshCw } from "lucide-react";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { guardianService } from "@/services";
import { Guardian, Student } from "@/types";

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
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !guardian?.id) return;

    let isMounted = true;
    const fetchStudents = async () => {
      try {
        setIsLoading(true);
        const res = await guardianService.getGuardianStudents(guardian.id);
        if (!isMounted) return;
        const data = res.data?.data || res.data || [];
        setStudents(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Gagal memuat siswa bimbingan wali:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchStudents();
    return () => {
      isMounted = false;
    };
  }, [isOpen, guardian?.id]);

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
            <RefreshCw size={24} className="animate-spin mx-auto text-primary" />
            <p className="text-xs font-semibold">Memuat daftar siswa...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="p-8 text-center text-text-muted italic text-sm rounded-[6px] border border-border bg-bg">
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
                  className="rounded-[6px] border border-border bg-white p-3.5 flex items-center justify-between gap-4 shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-[4px] bg-primary/10 p-2.5 text-primary">
                      <UserCheck size={20} />
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-bold text-navy">{name}</h4>
                      <p className="text-xs text-text-muted">
                        NIS: <span className="font-mono font-bold text-navy">{student.student_number}</span> | {email}
                      </p>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="block text-xs font-semibold text-primary">{className}</span>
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
