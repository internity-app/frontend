import React, { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { Save, PlusCircle, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import { Major, Role } from "@/types";

interface MajorFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData: Major | null;
  supervisors: Record<string, unknown>[];
  onSuccess: () => void;
}

export function MajorFormModal({
  isOpen,
  onClose,
  initialData,
  supervisors,
  onSuccess,
}: MajorFormModalProps) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [headOfMajorId, setHeadOfMajorId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Quick Assign Role Modal state
  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false);
  const [selectedUserToAssign, setSelectedUserToAssign] = useState("");
  const [isAssigningRole, setIsAssigningRole] = useState(false);
  const [rolesList, setRolesList] = useState<Role[]>([]);

  useEffect(() => {
    if (initialData) {
      setCode(initialData.code ?? "");
      setName(initialData.name ?? "");
      setDescription(initialData.description ?? "");
      setHeadOfMajorId(initialData.head_of_major_id ? String(initialData.head_of_major_id) : "");
    } else {
      setCode("");
      setName("");
      setDescription("");
      setHeadOfMajorId("");
    }
  }, [initialData, isOpen]);

  // Fetch roles list when quick assign modal is opened
  useEffect(() => {
    if (isAssignRoleModalOpen && rolesList.length === 0) {
      api.get("/v1/system/roles").then((res) => {
        setRolesList(res.data?.data || res.data || []);
      }).catch(err => console.error(err));
    }
  }, [isAssignRoleModalOpen, rolesList.length]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      toast.error("Kode dan Nama Jurusan wajib diisi.");
      return;
    }

    try {
      setIsSubmitting(true);
      const payload: Record<string, unknown> = {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        description: description.trim() || null,
        head_of_major_id: headOfMajorId ? parseInt(headOfMajorId) : null,
      };

      if (initialData) {
        await api.put(`/v1/school/majors/${initialData.id}`, payload);
        toast.success("Jurusan berhasil diperbarui.");
      } else {
        await api.post("/v1/school/majors", payload);
        toast.success("Jurusan berhasil ditambahkan.");
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error(err);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || "Terjadi kesalahan saat menyimpan data.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAssignRole = async () => {
    if (!selectedUserToAssign) return;
    
    // Find Kaprog role ID
    const kaprogRole = rolesList.find(r => r.name === "Kaprog/Kaprodi" || r.name === "Kaprog");
    if (!kaprogRole) {
      toast.error("Role Kaprog tidak ditemukan di sistem.");
      return;
    }

    const targetSupervisor = supervisors.find(s => String(s.id) === selectedUserToAssign);
    if (!targetSupervisor?.user_id) {
      toast.error("ID Pengguna tidak valid.");
      return;
    }

    setIsAssigningRole(true);
    try {
      // Collect existing roles and add the new one
      const existingRoles = (targetSupervisor.roles as string[]) || [];
      const roleIdsToKeep = rolesList
        .filter(r => existingRoles.includes(r.name))
        .map(r => r.id);
      
      const payload: Record<string, unknown> = {
        role_ids: [...roleIdsToKeep, kaprogRole.id]
      };
      
      if (targetSupervisor.employee_number) {
        payload.nip = targetSupervisor.employee_number;
      }

      await api.put(`/v1/system/users/${targetSupervisor.user_id}`, payload);
      toast.success("Role Kaprog berhasil ditambahkan kepada pengguna.");
      
      // Auto-select the newly assigned user
      setHeadOfMajorId(String(targetSupervisor.id));
      
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");
      
      // Refresh supervisors data silently
      onSuccess();
    } catch (err: unknown) {
      console.error(err);
      toast.error("Terjadi kesalahan saat menugaskan role.");
    } finally {
      setIsAssigningRole(false);
    }
  };

  // Filter supervisors that already have Kaprog role
  const eligibleSupervisors = supervisors.filter(s => {
    const r = (s.roles as string[]) || [];
    return r.includes("Kaprog/Kaprodi") || r.includes("Kaprog");
  });

  // Remaining supervisors
  const ineligibleSupervisors = supervisors.filter(s => {
    const r = (s.roles as string[]) || [];
    return !r.includes("Kaprog/Kaprodi") && !r.includes("Kaprog");
  });

  return (
    <>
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
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-zinc-700">Kepala Jurusan (Kaprog)</label>
                <button
                  type="button"
                  onClick={() => setIsAssignRoleModalOpen(true)}
                  className="text-xs text-primary font-medium flex items-center gap-1 hover:underline"
                >
                  <PlusCircle size={12} />
                  Tugaskan Role
                </button>
              </div>
              <select
                value={headOfMajorId}
                onChange={(e) => setHeadOfMajorId(e.target.value)}
                className="w-full rounded-md border text-zinc-600 border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-500 transition cursor-pointer"
              >
                <option value="">-- Pilih Kepala Jurusan --</option>
                {eligibleSupervisors.map((s: Record<string, unknown>) => (
                  <option key={s.id as number} value={s.id as number}>
                    {(s.full_name as string) || ((s.user as Record<string, unknown>)?.full_name as string) || "Supervisor"} {s.employee_number ? `(${s.employee_number as string})` : ""}
                  </option>
                ))}
              </select>
              <p className="text-xs text-zinc-500 mt-1.5">
                Hanya menampilkan guru yang memiliki role Kaprog. Jika guru tidak ada, klik "Tugaskan Role" di atas.
              </p>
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

      {/* Quick Assign Role Modal */}
      <Modal
        isOpen={isAssignRoleModalOpen}
        onClose={() => {
          setIsAssignRoleModalOpen(false);
          setSelectedUserToAssign("");
        }}
        title="Tugaskan Role Kaprog"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-600">
            Pilih guru yang ingin Anda jadikan Kepala Jurusan. Sistem akan secara otomatis menambahkan Role Kaprog kepada pengguna tersebut.
          </p>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Pilih Guru</label>
            <select
              value={selectedUserToAssign}
              onChange={(e) => setSelectedUserToAssign(e.target.value)}
              className="w-full rounded-md border text-zinc-600 border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-500 transition cursor-pointer"
            >
              <option value="">-- Pilih Guru --</option>
              {ineligibleSupervisors.map((s: Record<string, unknown>) => (
                <option key={s.id as number} value={s.id as number}>
                  {(s.full_name as string) || ((s.user as Record<string, unknown>)?.full_name as string) || "Supervisor"} {s.employee_number ? `(${s.employee_number as string})` : ""}
                </option>
              ))}
            </select>
            {ineligibleSupervisors.length === 0 && (
              <p className="text-xs text-amber-600 mt-1">Semua guru sudah memiliki role Kaprog.</p>
            )}
          </div>
        </div>
        <div className="flex items-center justify-end mt-6 pt-4 border-t border-zinc-100 gap-2">
          <Button 
            type="button" 
            variant="outline" 
            size="sm" 
            onClick={() => {
              setIsAssignRoleModalOpen(false);
              setSelectedUserToAssign("");
            }} 
            disabled={isAssigningRole}
          >
            Batal
          </Button>
          <Button 
            type="button" 
            variant="solid" 
            size="sm" 
            onClick={handleAssignRole}
            disabled={isAssigningRole || !selectedUserToAssign} 
            className="flex items-center gap-1.5"
          >
            <CheckCircle2 size={14} />
            {isAssigningRole ? "Memproses..." : "Tugaskan"}
          </Button>
        </div>
      </Modal>
    </>
  );
}
