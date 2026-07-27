"use client";

import React, { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { Save, PlusCircle, CheckCircle2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { Major, Role } from "@/types";
import { academicService, userService } from "@/services";

interface MajorEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData: Major | null;
  supervisors: Record<string, unknown>[];
  onSuccess: () => void;
}

export function MajorEditModal({
  isOpen,
  onClose,
  initialData,
  supervisors,
  onSuccess,
}: MajorEditModalProps) {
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
    }
  }, [initialData, isOpen]);

  useEffect(() => {
    if (isAssignRoleModalOpen && rolesList.length === 0) {
      userService.getRoles().then((res) => {
        setRolesList(res.data?.data || res.data || []);
      }).catch(err => console.error(err));
    }
  }, [isAssignRoleModalOpen, rolesList.length]);

  if (!isOpen || !initialData) return null;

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

      await academicService.updateMajor(initialData.id, payload);
      toast.success("Jurusan berhasil diperbarui.");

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
    
    const kaprogRole = rolesList.find(r => r.name === "Kaprog" || r.name === "Kaprog/Kaprodi");
    if (!kaprogRole) {
      toast.error("Role Kaprog/Kaprodi tidak ditemukan di sistem.");
      return;
    }

    const targetSupervisor = supervisors.find(s => String(s.id) === selectedUserToAssign);
    if (!targetSupervisor?.user_id) {
      toast.error("ID Pengguna tidak valid.");
      return;
    }

    setIsAssigningRole(true);
    try {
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

      await userService.updateUser(targetSupervisor.user_id as number | string, payload);
      toast.success("Role Kaprog berhasil ditambahkan kepada pengguna.");
      
      setHeadOfMajorId(String(targetSupervisor.id));
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");
    } catch (err: unknown) {
      console.error(err);
      toast.error("Terjadi kesalahan saat menugaskan role.");
    } finally {
      setIsAssigningRole(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Edit Program Keahlian / Jurusan"
        size="md"
        isSubmitting={isSubmitting}
      >
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <Input
              label="Kode Jurusan"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Contoh: RPL, TKJ, AKL"
              required
            />
            <Input
              label="Nama Jurusan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Rekayasa Perangkat Lunak"
              required
            />
            
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                Ketua Program Keahlian (Kaprog)
              </label>
              <div className="flex gap-2">
                <select
                  value={headOfMajorId}
                  onChange={(e) => setHeadOfMajorId(e.target.value)}
                  className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="">-- Pilih Pembimbing / Kaprog --</option>
                  {supervisors.map((sup) => {
                    const u = sup.user as Record<string, unknown> | undefined;
                    const roles = (sup.roles as string[]) || [];
                    const isKaprog = roles.includes("Kaprog") || roles.includes("Kaprog/Kaprodi");
                    return (
                      <option key={sup.id as number} value={sup.id as number}>
                        {(sup.employee_number as string) ? `[${sup.employee_number}] ` : ""}
                        {(u?.full_name as string) || (sup.full_name as string) || "Tanpa Nama"}
                        {isKaprog ? " (Kaprog)" : ""}
                      </option>
                    );
                  })}
                </select>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAssignRoleModalOpen(true)}
                  title="Tugaskan Role Kaprog ke Pengguna"
                  className="flex items-center gap-1.5 whitespace-nowrap"
                >
                  <PlusCircle size={15} />
                  Beri Role Kaprog
                </Button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Deskripsi</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Deskripsi singkat mengenai jurusan ini..."
                rows={3}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end mt-6 pt-4 border-t border-zinc-100 gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" variant="solid" size="sm" disabled={isSubmitting} className="flex items-center gap-1.5">
              <Save size={14} />
              {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isAssignRoleModalOpen}
        onClose={() => setIsAssignRoleModalOpen(false)}
        title="Tugaskan Role Kaprog"
        size="md"
        isSubmitting={isAssigningRole}
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-600">
            Pilih staf pembimbing yang akan diberikan akses role <strong>Kaprog / Kaprodi</strong> di sistem.
          </p>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">
              Pilih Pengguna Pembimbing
            </label>
            <select
              value={selectedUserToAssign}
              onChange={(e) => setSelectedUserToAssign(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="">-- Pilih Staf --</option>
              {supervisors.map((sup) => {
                const u = sup.user as Record<string, unknown> | undefined;
                const roles = (sup.roles as string[]) || [];
                const hasRole = roles.includes("Kaprog") || roles.includes("Kaprog/Kaprodi");
                return (
                  <option key={sup.id as number} value={sup.id as number}>
                    {(sup.employee_number as string) ? `[${sup.employee_number}] ` : ""}
                    {(u?.full_name as string) || (sup.full_name as string) || "Tanpa Nama"}
                    {hasRole ? " (Sudah Kaprog)" : ""}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex items-center justify-end mt-6 pt-4 border-t border-zinc-100 gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAssignRoleModalOpen(false)} disabled={isAssigningRole}>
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
              {isAssigningRole ? "Menugaskan..." : "Tugaskan Role"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
