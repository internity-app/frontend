"use client";

import React, { useState, useEffect, useRef } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { Save } from "lucide-react";
import { api } from "@/lib/api";

interface AcademicYearFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData: any;
  onSuccess: () => void;
  showToast: (title: string, msg: string, type: any) => void;
}

export function AcademicYearFormModal({
  isOpen,
  onClose,
  initialData,
  onSuccess,
  showToast,
}: AcademicYearFormModalProps) {
  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name || "");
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
      showToast("Peringatan", "Nama tahun ajaran wajib diisi", "error");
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
        await api.put(`/v1/school/academic-years/${initialData.id}`, payload);
        showToast("Berhasil", "Tahun ajaran berhasil diperbarui.", "success");
      } else {
        await api.post("/v1/school/academic-years", payload);
        showToast("Berhasil", "Tahun ajaran berhasil ditambahkan.", "success");
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      const msg = err.response?.data?.message || "Terjadi kesalahan saat memproses data.";
      showToast("Gagal", msg, "error");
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
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">
              Tahun Ajaran <span className="text-red-500">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: 2026/2027"
              required
            />
          </div>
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
