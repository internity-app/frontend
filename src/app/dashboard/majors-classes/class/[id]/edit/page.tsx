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
import { ClassModel, Major, Role, User } from "@/types";
import { GraduationCap, Save, X, RefreshCw, PlusCircle, CheckCircle2 } from "lucide-react";

interface Supervisor {
  id: number;
  user_id: number;
  full_name?: string;
  employee_number?: string;
  roles?: string[];
  user?: User;
}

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

  const canUpdate = hasPermission("classes:update");

  // Sync title
  useEffect(() => {
    setHeaderTitle(`Kelola Kelas > Sunting Kelas #${classId}`);
    return () => setHeaderTitle("");
  }, [setHeaderTitle, classId]);

  const [majors, setMajors] = useState<Major[]>([]);
  const [supervisors, setSupervisors] = useState<Supervisor[]>([]);
  const [targetClass, setTargetClass] = useState<ClassModel | null>(null);

  const [isMajorsLoading, setIsMajorsLoading] = useState(true);
  const [isClassLoading, setIsClassLoading] = useState(true);
  const [waliKelasRoleId, setWaliKelasRoleId] = useState<number | null>(null);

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

  const fetchMetadataAndClass = async () => {
    try {
      setIsMajorsLoading(true);
      setIsClassLoading(true);

      const [classRes, majorsRes, rolesRes] = await Promise.all([
        academicService.getClassById(classId),
        academicService.getMajors({ per_page: 20 }),
        userService.getRoles()
      ]);

      setMajors(majorsRes.data?.data || []);

      const rolesData = rolesRes.data?.data || rolesRes.data || [];
      setRolesList(Array.isArray(rolesData) ? (rolesData as Role[]) : []);
      const r = (rolesData as Role[]).find(x => x.name === "Wali Kelas");
      if (r) setWaliKelasRoleId(r.id);

      await fetchSupervisors();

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
    try {
      const rList = rolesList.length > 0 ? rolesList : ((await userService.getRoles()).data?.data || []) as Role[];
      const targetRole = rList.find(r => r.name === "Wali Kelas" || r.name.toLowerCase().includes("wali"));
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
      console.error("Gagal memuat opsi Wali Kelas:", err);
      return [];
    }
  }, [rolesList]);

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
    
    const psRole = rolesList.find(r => r.name === "Wali Kelas");
    if (!psRole) {
      toast.error("Role Wali Kelas tidak ditemukan di sistem.");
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

      // Append Wali Kelas role if not already present
      if (!roleIds.includes(psRole.id)) {
        roleIds.push(psRole.id);
      }
      
      const payload: Record<string, unknown> = {
        role_ids: roleIds
      };
      
      if (targetSupervisor.employee_number) {
        payload.nip = targetSupervisor.employee_number;
      }

      await userService.updateUser(targetSupervisor.user_id, payload);
      toast.success("Role Wali Kelas berhasil ditambahkan kepada pengguna.");
      
      await fetchSupervisors();

      setHomeroomTeacherId(String(targetSupervisor.id));
      setHomeroomTeacherLabel((targetSupervisor.full_name as string) || "Guru");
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
    return !roles.includes("Wali Kelas");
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
        title="Tugaskan Role Wali Kelas"
        size="md"
        isSubmitting={isAssigningRole}
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-600">
            Pilih staf pembimbing yang <strong>belum memiliki role Wali Kelas</strong> untuk diberikan akses role tersebut di sistem.
          </p>

          <Select
            label="Pilih Guru Pembimbing"
            value={selectedUserToAssign}
            onChange={(e) => setSelectedUserToAssign(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Guru --" },
              ...ineligibleSupervisors.map((s: Supervisor) => ({
                value: String(s.id),
                label: `${s.full_name || s.user?.full_name || "Guru"} ${s.employee_number ? `(${s.employee_number})` : ""}`
              }))
            ]}
          />

          {ineligibleSupervisors.length === 0 && (
            <p className="text-xs text-amber-600 mt-1">Semua guru sudah memiliki role Wali Kelas.</p>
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
