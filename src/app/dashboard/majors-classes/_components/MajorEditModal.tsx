"use client";

import React, { useState, useEffect, useCallback } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Textarea from "@/components/ui/Textarea";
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
  const [headOfMajorLabel, setHeadOfMajorLabel] = useState("");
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
      setHeadOfMajorLabel((initialData as unknown as Record<string, unknown>).head_of_major ? ((initialData as unknown as Record<string, unknown>).head_of_major as Record<string, unknown>).full_name as string || "" : "");
    }
  }, [initialData, isOpen]);

  useEffect(() => {
    if (isAssignRoleModalOpen && rolesList.length === 0) {
      userService.getRoles().then((res) => {
        const rolesData = (res.data as Record<string, unknown>)?.data || res.data || [];
        setRolesList(Array.isArray(rolesData) ? (rolesData as Role[]) : []);
      }).catch(err => console.error(err));
    }
  }, [isAssignRoleModalOpen, rolesList.length]);

  const fetchKaprogOptions = useCallback(async (query: string) => {
    const res = await academicService.getSupervisors({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((s: Record<string, unknown>) => ({
      value: String(s.id),
      label: (s.full_name as string) || ((s.user as Record<string, unknown>)?.full_name as string) || "Guru",
      sublabel: `NIP: ${(s.employee_number as string) || "-"}`
    }));
  }, []);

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

      onSuccess();
    } catch (err: unknown) {
      console.error(err);
      toast.error("Terjadi kesalahan saat menugaskan role.");
    } finally {
      setIsAssigningRole(false);
    }
  };

  const ineligibleSupervisors = supervisors.filter((s: Record<string, unknown>) => {
    const roles = (s.roles as string[]) || [];
    return !roles.includes("Kaprog") && !roles.includes("Kaprog/Kaprodi");
  });

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Edit Jurusan"
        size="md"
        isSubmitting={isSubmitting}
      >
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <Input
              label="Kode Jurusan *"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Contoh: RPL, TKJ, AKL"
              required
            />
            <Input
              label="Nama Jurusan *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Rekayasa Perangkat Lunak"
              required
            />
            
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-zinc-700">
                  Ketua Program Keahlian (Kaprog)
                </label>
                <button
                  type="button"
                  onClick={() => setIsAssignRoleModalOpen(true)}
                  className="text-xs text-primary font-medium flex items-center gap-1 hover:underline"
                >
                  <PlusCircle size={12} />
                  Tugaskan Role
                </button>
              </div>

              <AsyncSelect
                placeholder="Ketik nama Kaprog..."
                value={headOfMajorId}
                initialLabel={headOfMajorLabel}
                onChange={(val, opt) => {
                  setHeadOfMajorId(val);
                  setHeadOfMajorLabel(opt?.label || "");
                }}
                fetchOptions={fetchKaprogOptions}
              />
            </div>

            <Textarea
              label="Deskripsi"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deskripsi singkat mengenai jurusan ini..."
              rows={3}
            />
          </div>

          <div className="flex items-center justify-end mt-6 pt-4 border-t border-zinc-100 gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" variant="solid" size="sm" disabled={isSubmitting} className="flex items-center gap-1.5 shadow-sm">
              <Save size={14} />
              {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isAssignRoleModalOpen}
        onClose={() => setIsAssignRoleModalOpen(false)}
        title="Tugaskan Role Kaprog ke Staf Pembimbing"
        size="md"
        isSubmitting={isAssigningRole}
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-600">
            Pilih staf pembimbing yang <strong>belum memiliki role Kaprog / Kaprodi</strong> untuk diberikan akses role tersebut di sistem.
          </p>

          <Select
            label="Pilih Pengguna Pembimbing (Belum Memiliki Role Kaprog)"
            value={selectedUserToAssign}
            onChange={(e) => setSelectedUserToAssign(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Staf Pembimbing --" },
              ...ineligibleSupervisors.map((s: Record<string, unknown>) => ({
                value: String(s.id),
                label: `${(s.full_name as string) || ((s.user as Record<string, unknown>)?.full_name as string) || "Guru"} ${s.employee_number ? `(${s.employee_number})` : ""}`
              }))
            ]}
          />

          {ineligibleSupervisors.length === 0 && (
            <p className="text-xs text-amber-600 mt-1">Semua guru sudah memiliki role Kaprog.</p>
          )}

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
