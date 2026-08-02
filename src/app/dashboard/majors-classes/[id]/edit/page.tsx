"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { BookOpen, Save, PlusCircle, CheckCircle2 } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import PermissionGate from "@/components/auth/PermissionGate";

import { useLayout } from "@/context/LayoutContext";
import { academicService, userService } from "@/services";
import { toast } from "@/lib/toast";
import { Role, Major, User } from "@/types";

interface Supervisor {
  id: number;
  user_id: number;
  full_name?: string;
  employee_number?: string;
  roles?: string[];
  user?: User;
}

export default function EditMajorPage() {
  const router = useRouter();
  const params = useParams();
  const majorId = Number(params.id);
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Ubah Jurusan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [headOfMajorId, setHeadOfMajorId] = useState("");
  const [headOfMajorLabel, setHeadOfMajorLabel] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Quick Assign Role Modal state
  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false);
  const [selectedUserToAssign, setSelectedUserToAssign] = useState("");
  const [isAssigningRole, setIsAssigningRole] = useState(false);
  const [rolesList, setRolesList] = useState<Role[]>([]);
  const [supervisors, setSupervisors] = useState<Supervisor[]>([]);
  const [kaprogRoleId, setKaprogRoleId] = useState<number | null>(null);

  const fetchSupervisors = useCallback(async () => {
    try {
      const [supervisorsRes, usersRes] = await Promise.all([
        academicService.getSupervisors(),
        userService.getUsers(),
      ]);
      const usersData = (usersRes.data?.data || []) as User[];
      const mapped: Supervisor[] = (supervisorsRes.data?.data || []).map((s: Supervisor) => {
        const u = usersData.find((user) => user.id === s.user_id);
        const rolesListMapped = (u?.roles || []).map((r: string | Role) => typeof r === "string" ? r : r.name);
        return { ...s, roles: rolesListMapped };
      });
      setSupervisors(mapped);
    } catch (err) {
      console.error("Gagal memuat data pembimbing:", err);
    }
  }, []);

  // Fetch initial data
  useEffect(() => {
    if (!majorId) return;
    let isMounted = true;

    const fetchData = async () => {
      try {
        setIsLoading(true);

        // Fetch major details + supervisors + roles in parallel
        const [majorsRes, rolesRes] = await Promise.all([
          academicService.getMajors({ per_page: 20 }),
          userService.getRoles()
        ]);

        if (!isMounted) return;

        const rolesData = rolesRes.data?.data || rolesRes.data || [];
        setRolesList(Array.isArray(rolesData) ? (rolesData as Role[]) : []);
        const r = (rolesData as Role[]).find(x => x.name === "Kaprog" || x.name === "Kaprog/Kaprodi");
        if (r) setKaprogRoleId(r.id);

        await fetchSupervisors();

        // Find the major
        const allMajors = majorsRes.data?.data || [];
        const found = (allMajors as Major[]).find((m) => m.id === majorId);

        if (found) {
          setCode(found.code ?? "");
          setName(found.name ?? "");
          setDescription(found.description ?? "");
          setHeadOfMajorId(found.head_of_major_id ? String(found.head_of_major_id) : "");

          const headOfMajor = (found as unknown as Record<string, unknown>).head_of_major as Record<string, unknown> | undefined;
          setHeadOfMajorLabel(headOfMajor ? (headOfMajor.full_name as string) || "" : "");
        }
      } catch (err) {
        console.error("Gagal memuat data jurusan:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchData();
    return () => {
      isMounted = false;
    };
  }, [majorId, fetchSupervisors]);

  const fetchKaprogOptions = useCallback(async (query: string) => {
    try {
      const rList = rolesList.length > 0 ? rolesList : ((await userService.getRoles()).data?.data || []) as Role[];
      const targetRole = rList.find(r => r.name === "Kaprog/Kaprodi" || r.name === "Kaprog" || r.name.toLowerCase().includes("kaprog"));
      if (!targetRole?.id) return [];

      const [usersRes, supervisorsRes] = await Promise.all([
        userService.getUsers({ role_id: targetRole.id, search: query, per_page: 20 }),
        academicService.getSupervisors()
      ]);

      const usersList = (usersRes.data?.data || usersRes.data || []) as User[];
      const supervisorsList = (supervisorsRes.data?.data || supervisorsRes.data || []) as Record<string, unknown>[];

      return usersList
        .map((u: User) => {
          const s = supervisorsList.find((x) => Number(x.user_id) === u.id);
          if (!s) return null;
          return {
            value: String(s.id),
            label: u.full_name,
            sublabel: `NIP: ${(s.employee_number as string) || "-"}`
          };
        })
        .filter(Boolean) as { value: string; label: string; sublabel: string }[];
    } catch (err) {
      console.error("Gagal memuat opsi Kaprog:", err);
      return [];
    }
  }, [rolesList]);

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

      await academicService.updateMajor(majorId, payload);
      sessionStorage.setItem("alert_message_success", `Jurusan '${name.trim()}' berhasil diperbarui.`);
      router.push("/dashboard/majors-classes");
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
      // Fetch fresh user data
      const userRes = await userService.getUserById(targetSupervisor.user_id);
      const userData = (userRes.data?.data || userRes.data) as User;
      
      // Extract string names of current roles (handling both string and object structures)
      const currentRoleNames: string[] = (userData.roles || []).map((r: string | Role) => {
        if (typeof r === "string") return r;
        if (r && typeof r === "object" && "name" in r) return r.name;
        return "";
      }).filter(Boolean);

      // Map current role names to role IDs
      const roleIds = rolesList
        .filter(r => currentRoleNames.includes(r.name))
        .map(r => r.id);

      // Append Kaprog role if not already present
      if (!roleIds.includes(kaprogRole.id)) {
        roleIds.push(kaprogRole.id);
      }

      const payload: Record<string, unknown> = {
        role_ids: roleIds
      };

      if (targetSupervisor.employee_number) {
        payload.nip = targetSupervisor.employee_number;
      }

      await userService.updateUser(targetSupervisor.user_id, payload);
      toast.success("Role Kaprog berhasil ditambahkan kepada pengguna.");

      await fetchSupervisors();

      setHeadOfMajorId(String(targetSupervisor.id));
      setHeadOfMajorLabel((targetSupervisor.full_name as string) || "Guru");
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");
    } catch (err: unknown) {
      console.error(err);
      toast.error("Terjadi kesalahan saat menugaskan role.");
    } finally {
      setIsAssigningRole(false);
    }
  };

  const ineligibleSupervisors = supervisors.filter((s: Supervisor) => {
    const roles = s.roles || [];
    return !roles.includes("Kaprog") && !roles.includes("Kaprog/Kaprodi");
  });

  if (isLoading) {
    return (
      <div className="p-12 text-center text-text-muted">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
        <p className="mt-2 text-xs font-semibold">Memuat data jurusan...</p>
      </div>
    );
  }

  return (
    <PermissionGate permission="classes:update">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Jurusan"
          subtitle="Perbarui data program keahlian / jurusan."
          backUrl="/dashboard/majors-classes"
          icon={BookOpen}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Kode Jurusan *"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Contoh: RPL, TKJ, AKL"
            />

            <Input
              label="Nama Jurusan *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Rekayasa Perangkat Lunak"
            />

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-medium uppercase tracking-[0.03em] text-text-muted">
                  Ketua Program Keahlian (Kaprog)
                </label>
                <button
                  type="button"
                  onClick={() => setIsAssignRoleModalOpen(true)}
                  className="text-xs text-primary font-medium flex items-center gap-1 hover:underline cursor-pointer"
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

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/majors-classes")} disabled={isSubmitting}>
                Batal
              </Button>
              <Button type="submit" variant="solid" isLoading={isSubmitting} className="flex items-center gap-1.5">
                <Save size={14} />
                Simpan Perubahan
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* Modal Tugaskan Role Kaprog — tetap modal karena ini aksi utilitas, bukan form CRUD utama */}
      <Modal
        isOpen={isAssignRoleModalOpen}
        onClose={() => setIsAssignRoleModalOpen(false)}
        title="Tugaskan Role Kaprog ke Staf Pembimbing"
        size="md"
        isSubmitting={isAssigningRole}
      >
        <div className="space-y-4">
          <p className="text-sm text-text-muted">
            Pilih staf pembimbing yang <strong>belum memiliki role Kaprog / Kaprodi</strong> untuk diberikan akses role tersebut di sistem.
          </p>

          <Select
            label="Pilih Pengguna Pembimbing (Belum Memiliki Role Kaprog)"
            value={selectedUserToAssign}
            onChange={(e) => setSelectedUserToAssign(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Staf Pembimbing --" },
              ...ineligibleSupervisors.map((s: Supervisor) => ({
                value: String(s.id),
                label: `${s.full_name || s.user?.full_name || "Guru"} ${s.employee_number ? `(${s.employee_number})` : ""}`
              }))
            ]}
          />

          {ineligibleSupervisors.length === 0 && (
            <p className="text-xs text-warning mt-1">Semua guru sudah memiliki role Kaprog.</p>
          )}

          <div className="flex items-center justify-end pt-4 border-t border-border gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsAssignRoleModalOpen(false)} disabled={isAssigningRole}>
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
    </PermissionGate>
  );
}
