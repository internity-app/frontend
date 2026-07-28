"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Modal from "@/components/ui/Modal";
import PermissionGate from "@/components/auth/PermissionGate";
import { academicService, userService } from "@/services";
import { toast } from "@/lib/toast";
import { ClassModel, Major, Role } from "@/types";
import { GraduationCap, Save, X, RefreshCw, PlusCircle, CheckCircle2 } from "lucide-react";

export default function EditClassPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();

  const classId = params?.id ? parseInt(params.id as string) : 0;

  // Form states
  const [level, setLevel] = useState("");
  const [name, setName] = useState("");
  const [majorId, setMajorId] = useState("");
  const [homeroomTeacherId, setHomeroomTeacherId] = useState("");
  const [homeroomTeacherLabel, setHomeroomTeacherLabel] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  // Quick Assign Role Modal state
  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false);
  const [selectedUserToAssign, setSelectedUserToAssign] = useState("");
  const [isAssigningRole, setIsAssigningRole] = useState(false);
  const [rolesList, setRolesList] = useState<Role[]>([]);

  const canUpdate = hasRole("Super Admin") || hasPermission("classes:update");

  // Sync title
  useEffect(() => {
    setHeaderTitle(`Kelola Kelas > Sunting Kelas #${classId}`);
    return () => setHeaderTitle("");
  }, [setHeaderTitle, classId]);

  const [majors, setMajors] = useState<Major[]>([]);
  const [supervisors, setSupervisors] = useState<Record<string, unknown>[]>([]);
  const [targetClass, setTargetClass] = useState<ClassModel | null>(null);

  const [isMajorsLoading, setIsMajorsLoading] = useState(true);
  const [isClassLoading, setIsClassLoading] = useState(true);

  const fetchMetadataAndClass = async () => {
    try {
      setIsMajorsLoading(true);
      setIsClassLoading(true);

      const [majorsRes, supervisorsRes, classRes, usersRes] = await Promise.all([
        academicService.getMajors({ per_page: 20 }),
        academicService.getSupervisors({ per_page: 50 }),
        academicService.getClassById(classId),
        userService.getUsers({ per_page: 50 })
      ]);

      setMajors(majorsRes.data?.data || []);
      
      const usersData = usersRes.data?.data || [];
      const mappedSupervisors = (supervisorsRes.data?.data || []).map((s: Record<string, unknown>) => {
        const u = ((usersData as unknown) as Record<string, unknown>[]).find((user) => user.id === s.user_id);
        return { ...s, roles: u?.roles || [] };
      });
      setSupervisors(mappedSupervisors);

      const fetchedClass = classRes.data?.data || classRes.data || null;
      setTargetClass(fetchedClass as ClassModel | null);

      if (fetchedClass) {
        const c = fetchedClass as ClassModel;
        setLevel(String(c.level ?? ""));
        setName(c.name ?? "");
        setMajorId(c.major?.id ? String(c.major.id) : (c as unknown as Record<string, unknown>).major_id ? String((c as unknown as Record<string, unknown>).major_id) : "");
        const cRec = c as unknown as Record<string, unknown>;
        const teacherObj = cRec.homeroom_teacher as Record<string, unknown> | null | undefined;
        const teacherVal = teacherObj?.id ? String(teacherObj.id) : cRec.homeroom_teacher_id ? String(cRec.homeroom_teacher_id) : "";
        setHomeroomTeacherId(teacherVal);
        setHomeroomTeacherLabel((teacherObj?.full_name as string) || "");
      }
    } catch (err) {
      console.error(err);
      toast.error("Gagal memuat data kelas.");
    } finally {
      setIsMajorsLoading(false);
      setIsClassLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && classId) fetchMetadataAndClass();
  }, [authLoading, classId]);

  // Async option fetcher for Wali Kelas
  const fetchTeacherOptions = useCallback(async (query: string) => {
    const res = await academicService.getSupervisors({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((s: Record<string, unknown>) => ({
      value: String(s.id),
      label: (s.full_name as string) || ((s.user as Record<string, unknown>)?.full_name as string) || "Guru",
      sublabel: `NIP: ${(s.employee_number as string) || "-"}`
    }));
  }, []);

  useEffect(() => {
    if (isAssignRoleModalOpen && rolesList.length === 0) {
      userService.getRoles().then((res: { data?: { data?: Role[] } }) => {
        const rolesData = res.data?.data || res.data || [];
        setRolesList(Array.isArray(rolesData) ? (rolesData as Role[]) : []);
      }).catch(err => console.error(err));
    }
  }, [isAssignRoleModalOpen, rolesList.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!level) {
      toast.error("Silakan pilih tingkat kelas.");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }
    if (!name.trim()) {
      toast.error("Silakan masukkan nama kelompok kelas.");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }
    if (!majorId) {
      toast.error("Silakan pilih jurusan penampung.");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    try {
      const payload: Record<string, unknown> = {
        level: parseInt(level),
        name: name.trim().toUpperCase(),
        major_id: parseInt(majorId),
        homeroom_teacher_id: homeroomTeacherId ? parseInt(homeroomTeacherId) : null,
      };

      await academicService.updateClass(classId, payload);

      sessionStorage.setItem("alert_message_success", "Data kelas berhasil diperbarui.");
      router.push("/dashboard/majors-classes");
    } catch (err: unknown) {
      isSavingRef.current = false;
      setIsSaving(false);
      console.error(err);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || "Gagal mengakhiri suntingan kelas.");
    }
  };

  const handleAssignRole = async () => {
    if (!selectedUserToAssign) return;
    
    const psRole = rolesList.find(r => r.name === "Pembimbing Sekolah" || r.name === "Wali Kelas");
    if (!psRole) {
      toast.error("Role Pembimbing Sekolah / Wali Kelas tidak ditemukan di sistem.");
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
        role_ids: [...roleIdsToKeep, psRole.id]
      };
      
      if (targetSupervisor.employee_number) {
        payload.nip = targetSupervisor.employee_number;
      }

      await userService.updateUser(targetSupervisor.user_id as number | string, payload);
      toast.success("Role berhasil ditambahkan kepada pengguna.");
      
      setHomeroomTeacherId(String(targetSupervisor.id));
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");

      fetchMetadataAndClass();
    } catch (err: unknown) {
      console.error(err);
      toast.error("Terjadi kesalahan saat menugaskan role.");
    } finally {
      setIsAssigningRole(false);
    }
  };

  const ineligibleSupervisors = supervisors.filter((s: Record<string, unknown>) => {
    const roles = (s.roles as string[]) || [];
    return !roles.includes("Pembimbing Sekolah");
  });

  if (authLoading || isMajorsLoading || isClassLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={24} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  if (!targetClass) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <p className="text-zinc-500">Kelas tidak ditemukan atau telah dihapus.</p>
        <Button variant="outline" onClick={() => router.push("/dashboard/majors-classes")}>
          Kembali ke Daftar Kelas
        </Button>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate}>
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      
      {/* Header bar */}
      <SubpageHeader
        title={`Sunting Kelas #${classId}`}
        subtitle="Perbarui data tingkat, wali kelas, dan jurusan penampung."
        backUrl="/dashboard/majors-classes"
        icon={GraduationCap}
      />

      {/* Form Card */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-5">
          
          <Select
            label="Tingkat Kelas *"
            required
            id="class_level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Tingkat --" },
              { value: "10", label: "Kelas 10 (Sepuluh)" },
              { value: "11", label: "Kelas 11 (Sebelas)" },
              { value: "12", label: "Kelas 12 (Dua Belas)" },
              { value: "13", label: "Kelas 13 (Tiga Belas - 4 Tahun)" },
            ]}
          />

          <Input
            label="Nama Kelompok Kelas *"
            required
            id="class_name"
            placeholder="Contoh: RPL 1, TKJ 2, AKL 3"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Select
            label="Jurusan Penampung *"
            required
            id="class_major_id"
            value={majorId}
            onChange={(e) => setMajorId(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Jurusan --" },
              ...majors.map((m: Major) => ({
                value: String(m.id),
                label: `${m.name} (${m.code})`,
              })),
            ]}
          />

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-700">Wali Kelas / Guru Pembimbing</label>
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
              placeholder="Ketik nama Wali Kelas..."
              value={homeroomTeacherId}
              initialLabel={homeroomTeacherLabel}
              onChange={(val, opt) => {
                setHomeroomTeacherId(val);
                setHomeroomTeacherLabel(opt?.label || "");
              }}
              fetchOptions={fetchTeacherOptions}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-6 border-t border-zinc-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push("/dashboard/majors-classes")}
              disabled={isSaving}
              className="flex items-center gap-1.5"
            >
              <X size={14} />
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              size="sm"
              disabled={isSaving}
              className="flex items-center gap-1.5 shadow-sm"
            >
              <Save size={14} />
              {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </div>

      {/* Quick Assign Role Modal */}
      <Modal
        isOpen={isAssignRoleModalOpen}
        onClose={() => setIsAssignRoleModalOpen(false)}
        title="Tugaskan Role Pembimbing Sekolah"
        size="md"
        isSubmitting={isAssigningRole}
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-600">
            Pilih staf pembimbing yang <strong>belum memiliki role Pembimbing Sekolah</strong> untuk diberikan akses role tersebut di sistem.
          </p>

          <Select
            label="Pilih Guru Pembimbing"
            value={selectedUserToAssign}
            onChange={(e) => setSelectedUserToAssign(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Guru --" },
              ...ineligibleSupervisors.map((s: Record<string, unknown>) => ({
                value: String(s.id),
                label: `${(s.full_name as string) || ((s.user as Record<string, unknown>)?.full_name as string) || "Guru"} ${s.employee_number ? `(${s.employee_number})` : ""}`
              }))
            ]}
          />

          {ineligibleSupervisors.length === 0 && (
            <p className="text-xs text-amber-600 mt-1">Semua guru sudah memiliki role Pembimbing Sekolah.</p>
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

    </div>
    </PermissionGate>
  );
}
