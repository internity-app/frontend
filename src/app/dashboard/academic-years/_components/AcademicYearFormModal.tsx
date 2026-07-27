"use client";

import React, { useState, useEffect, useRef } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { Save } from "lucide-react";
import { academicService } from "@/services";

import { AcademicYear } from "@/types";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

interface AcademicYearFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData: AcademicYear | null;
  onSuccess: () => void;
}

export function AcademicYearFormModal({
  isOpen,
  onClose,
  initialData,
  onSuccess,
}: AcademicYearFormModalProps) {
  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setIsActive(!!initialData.is_active);
    } else {
      setName("");
      setIsActive(false);
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (!name.trim()) {
      toast.error("Nama tahun ajaran wajib diisi", "Peringatan");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        is_active: isActive,
      };

      if (initialData) {
        await academicService.updateAcademicYear(initialData.id, payload);
        toast.success("Tahun ajaran berhasil diperbarui.", "Berhasil");
      } else {
        await academicService.createAcademicYear(payload);
        toast.success("Tahun ajaran berhasil ditambahkan.", "Berhasil");
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err), "Gagal");
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? "Edit Tahun Ajaran" : "Tambah Tahun Ajaran"}
      size="md"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-4">
          <Input
            label="Tahun Ajaran"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: 2026/2027"
            required
          />
          <div>
            <label className="flex items-center gap-2 cursor-pointer p-3 border border-zinc-200 rounded-md bg-zinc-50 hover:bg-zinc-100 transition">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-zinc-300"
              />
              <div>
                <span className="block text-sm font-bold text-zinc-800">Set sebagai Aktif</span>
                <span className="block text-xs text-zinc-500">Mengaktifkan tahun ajaran berjalan.</span>
              </div>
            </label>
          </div>
        </div>
        <div className="flex items-center justify-end mt-6 pt-4 border-t border-zinc-100 gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" variant="solid" size="sm" disabled={isSubmitting} className="flex items-center gap-1.5">
            <Save size={14} />
            {isSubmitting ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
