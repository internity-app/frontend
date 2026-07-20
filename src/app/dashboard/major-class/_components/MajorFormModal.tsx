import React, { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { Save } from "lucide-react";
import { api } from "@/lib/api";

interface MajorFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData: any;
  supervisors: any[];
  onSuccess: () => void;
  showToast: (title: string, msg: string, type: any) => void;
}

export function MajorFormModal({
  isOpen,
  onClose,
  initialData,
  supervisors,
  onSuccess,
  showToast,
}: MajorFormModalProps) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [headOfMajorId, setHeadOfMajorId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setCode(initialData.code || "");
      setName(initialData.name || "");
      setDescription(initialData.description || "");
      setHeadOfMajorId(initialData.head_of_major?.id?.toString() || "");
    } else {
      setCode("");
      setName("");
      setDescription("");
      setHeadOfMajorId("");
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      showToast("Peringatan", "Kode dan Nama Jurusan wajib diisi.", "error");
      return;
    }

    try {
      setIsSubmitting(true);
      const payload: any = {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        description: description.trim() || null,
        head_of_major_id: headOfMajorId ? parseInt(headOfMajorId) : null,
      };

      if (initialData) {
        await api.put(`/v1/school/majors/${initialData.id}`, payload);
        showToast("Berhasil", "Jurusan berhasil diperbarui.", "success");
      } else {
        await api.post("/v1/school/majors", payload);
        showToast("Berhasil", "Jurusan berhasil ditambahkan.", "success");
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      const msg = err.response?.data?.message || "Terjadi kesalahan saat menyimpan data.";
      showToast("Gagal", msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? "Edit Jurusan / Kompetensi" : "Tambah Jurusan Baru"}
      size="md"
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">
              Kode Singkat Jurusan <span className="text-red-500">*</span>
            </label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Contoh: RPL, TKJ, MM"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">
              Nama Kompetensi Keahlian <span className="text-red-500">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Rekayasa Perangkat Lunak"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Deskripsi Jurusan</label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deskripsi program keahlian..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Kepala Jurusan (Kaprog)</label>
            <select
              value={headOfMajorId}
              onChange={(e) => setHeadOfMajorId(e.target.value)}
              className="w-full rounded-md border text-zinc-600 border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-500 transition cursor-pointer"
            >
              <option value="">-- Pilih Kepala Jurusan --</option>
              {supervisors.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.full_name || s.user?.full_name || "Supervisor"} {s.employee_number ? `(${s.employee_number})` : ""}
                </option>
              ))}
            </select>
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
