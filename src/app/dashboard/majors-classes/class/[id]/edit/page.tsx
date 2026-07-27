"use client";

import React, { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useParams } from "next/navigation";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Modal from "@/components/ui/Modal";
import { toast } from "@/lib/toast";
import { Major, Role, ClassModel } from "@/types";
import { Save, ArrowLeft, RefreshCw, GraduationCap, PlusCircle, CheckCircle2 } from "lucide-react";

export default function EditClassPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const classId = params.id as string;

  // Form States
  const [level, setLevel] = useState("");
  const [name, setName] = useState("");
  const [majorId, setMajorId] = useState("");
  const [homeroomTeacherId, setHomeroomTeacherId] = useState("");
  
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  // Quick Assign Role Modal state
  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false);
  const [selectedUserToAssign, setSelectedUserToAssign] = useState("");
  const [isAssigningRole, setIsAssigningRole] = useState(false);
  const [rolesList, setRolesList] = useState<Role[]>([]);

  const canRead = hasRole("Super Admin") || hasPermission("classes:read");
  const canCreate = hasRole("Super Admin") || hasPermission("classes:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("classes:update");
  const canDelete = hasRole("Super Admin") || hasPermission("classes:delete");

  // Set page header title
  useEffect(() => {
    setHeaderTitle("Jurusan & Kelas > Edit Kelas");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [majors, setMajors] = useState<Major[]>([]);
  const [supervisors, setSupervisors] = useState<Record<string, unknown>[]>([]);
  const [targetClass, setTargetClass] = useState<ClassModel | null>(null);
  const [classesListForRelation, setClassesListForRelation] = useState<ClassModel[]>([]);

  const [isMajorsLoading, setIsMajorsLoading] = useState(true);
  const [isSupervisorsLoading, setIsSupervisorsLoading] = useState(true);
  const [isClassLoading, setIsClassLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !classId) return;
    let isMounted = true;
    const fetchMetadataAndClass = async () => {
      try {
        setIsMajorsLoading(true);
        setIsSupervisorsLoading(true);
        setIsClassLoading(true);

        const [majorsRes, supervisorsRes, classRes, relationClassesRes, usersRes] = await Promise.all([
          api.get("/v1/school/majors", { params: { per_page: 10 } }),
          api.get("/v1/school/supervisors", { params: { per_page: 1000 } }),
          api.get(`/v1/school/classes/${classId}`),
          api.get("/v1/school/classes", { params: { per_page: 10 } }),
          api.get("/v1/system/users", { params: { per_page: 1000 } })
        ]);

        if (!isMounted) return;

        setMajors(majorsRes.data?.data?.data || majorsRes.data?.data || []);
        
        const usersData = usersRes.data?.data?.data || usersRes.data?.data || [];
        const mappedSupervisors = (supervisorsRes.data?.data || []).map((s: Record<string, unknown>) => {
          const u = usersData.find((user: Record<string, unknown>) => user.id === s.user_id);
          return { ...s, roles: u?.roles || [] };
        });
        setSupervisors(mappedSupervisors);
        
        const resolvedClass = classRes.data || null;
        setTargetClass(resolvedClass);

        const relationClasses = relationClassesRes.data?.data?.data || relationClassesRes.data?.data || [];
        setClassesListForRelation(relationClasses);

        if (resolvedClass) {
          setLevel(String(resolvedClass.level ?? ""));
          setName(resolvedClass.name ?? "");
          
          const foundClass = relationClasses.find((c: ClassModel) => String(c.id) === String(classId));
          if (foundClass) {
            setMajorId(foundClass.major?.id ? String(foundClass.major.id) : "");
            setHomeroomTeacherId((foundClass as Record<string, unknown>).homeroom_teacher ? String(((foundClass as Record<string, unknown>).homeroom_teacher as Record<string, unknown>).id) : "");
          } else {
            setMajorId((resolvedClass as Record<string, unknown>).major ? String(((resolvedClass as Record<string, unknown>).major as Record<string, unknown>).id) : "");
            setHomeroomTeacherId((resolvedClass as Record<string, unknown>).homeroom_teacher ? String(((resolvedClass as Record<string, unknown>).homeroom_teacher as Record<string, unknown>).id) : "");
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) {
          setIsMajorsLoading(false);
          setIsSupervisorsLoading(false);
          setIsClassLoading(false);
        }
      }
    };
    fetchMetadataAndClass();
    return () => { isMounted = false; };
  }, [classId, authLoading]);

  // Fetch roles list when quick assign modal is opened
  useEffect(() => {
    if (isAssignRoleModalOpen && rolesList.length === 0) {
      api.get("/v1/system/roles").then((res) => {
        setRolesList(res.data?.data || res.data || []);
      }).catch(err => console.error(err));
    }
  }, [isAssignRoleModalOpen, rolesList.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!level) {
      toast.error("Silakan pilih tingkat kelas (12/13).");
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
      toast.error("Silakan pilih program keahlian (jurusan) kelas.");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    try {
      const payload = {
        level: parseInt(level),
        name: name.trim(),
        major_id: parseInt(majorId),
        homeroom_teacher_id: homeroomTeacherId ? parseInt(homeroomTeacherId) : null
      };

      await api.put(`/v1/school/classes/${classId}`, payload);
      
      sessionStorage.setItem("alert_message_success", `Kelompok kelas '${name}' berhasil disimpan.`);
      router.push("/dashboard/majors-classes");
    } catch (err: unknown) {
      isSavingRef.current = false;
      setIsSaving(false);
      console.error("Gagal memperbarui kelas:", err);
      const axiosErr = err as { response?: { data?: { message?: string, errors?: Record<string, string[]> } } };
      const validationErrors = axiosErr.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (axiosErr.response?.data?.message || "Terjadi kesalahan saat menyimpan data.");
      toast.error(errorText);

      // Reset guard HANYA jika gagal
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const handleAssignRole = async () => {
    if (!selectedUserToAssign) return;
    
    // Find Wali Kelas role ID
    const wkRole = rolesList.find(r => r.name === "Wali Kelas");
    if (!wkRole) {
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
      const existingRoles = (targetSupervisor.roles as string[]) || [];
      const roleIdsToKeep = rolesList
        .filter(r => existingRoles.includes(r.name))
        .map(r => r.id);
      
      const payload: Record<string, unknown> = {
        role_ids: [...roleIdsToKeep, wkRole.id]
      };
      
      if (targetSupervisor.employee_number) {
        payload.nip = targetSupervisor.employee_number;
      }

      await api.put(`/v1/system/users/${targetSupervisor.user_id}`, payload);
      toast.success("Role Wali Kelas berhasil ditambahkan kepada pengguna.");
      
      setHomeroomTeacherId(String(targetSupervisor.id));
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");
      
      // Auto-refresh metadata
      api.get("/v1/system/users", { params: { per_page: 1000 } }).then(usersRes => {
        const usersData = usersRes.data?.data?.data || usersRes.data?.data || [];
        setSupervisors(prev => prev.map(s => {
          const u = usersData.find((user: Record<string, unknown>) => user.id === s.user_id);
          return { ...s, roles: u?.roles || [] };
        }));
      });
    } catch (err: unknown) {
      console.error(err);
      toast.error("Terjadi kesalahan saat menugaskan role.");
    } finally {
      setIsAssigningRole(false);
    }
  };

  const eligibleSupervisors = supervisors.filter(s => {
    const r = (s.roles as string[]) || [];
    return r.includes("Wali Kelas");
  });
  const ineligibleSupervisors = supervisors.filter(s => {
    const r = (s.roles as string[]) || [];
    return !r.includes("Wali Kelas");
  });

  const isLoading = isMajorsLoading || isSupervisorsLoading || isClassLoading;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-200">
      
      {/* Header bar */}
      <SubpageHeader
        title={`Edit Rombel Kelas #${classId}`}
        subtitle="Perbarui data kelompok rombongan belajar siswa."
        backUrl="/dashboard/majors-classes"
        icon={GraduationCap}
      />

      {/* Form Card */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-5">
          
          <Select
            label="Tingkat Kelas"
            required
            id="class_level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Tingkat --" },
              { value: "12", label: "Kelas 12" },
              { value: "13", label: "Kelas 13" }
            ]}
          />

          <Input
            label="Nama Rombel Kelas"
            required
            id="class_name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: XII RPL 1, XI TKJ 2"
          />

          <Select
            label="Program Keahlian (Jurusan)"
            required
            id="class_major"
            value={majorId}
            onChange={(e) => setMajorId(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Jurusan --" },
              ...majors.map((m: Major) => ({
                value: String(m.id),
                label: `${m.name} (${m.code})`
              }))
            ]}
          />

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-700">Wali Kelas</label>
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
              id="class_homeroom_teacher"
              value={homeroomTeacherId}
              onChange={(e) => setHomeroomTeacherId(e.target.value)}
              className="w-full rounded-md border text-zinc-600 border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-500 transition cursor-pointer"
            >
              <option value="">-- Pilih Wali Kelas --</option>
              {eligibleSupervisors.map((s: Record<string, unknown>) => (
                <option key={s.id as number} value={s.id as number}>
                  {s.employee_number ? `${(s.full_name as string) || "Guru"} (${s.employee_number as string})` : ((s.full_name as string) || "Guru")}
                </option>
              ))}
            </select>
            <p className="text-xs text-zinc-500 mt-1.5">
              Hanya menampilkan guru yang memiliki role Wali Kelas. Jika guru tidak ada, klik "Tugaskan Role" di atas.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 pt-4 border-t border-zinc-100 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/majors-classes")}
            >
              Batal
            </Button>
            
            <Button
              type="submit"
              variant="solid"
              disabled={isSaving}
              isLoading={isSaving}
              className="flex justify-center items-center gap-1.5"
            >
              <Save size={14} />
              Simpan Perubahan
            </Button>
          </div>

        </form>
      </div>

      {/* Quick Assign Role Modal */}
      <Modal
        isOpen={isAssignRoleModalOpen}
        onClose={() => {
          setIsAssignRoleModalOpen(false);
          setSelectedUserToAssign("");
        }}
        title="Tugaskan Role Wali Kelas"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-600">
            Pilih guru yang ingin Anda jadikan Wali Kelas. Sistem akan secara otomatis menambahkan Role Wali Kelas kepada pengguna tersebut.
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
                  {(s.full_name as string) || "Guru"} {s.employee_number ? `(${s.employee_number as string})` : ""}
                </option>
              ))}
            </select>
            {ineligibleSupervisors.length === 0 && (
              <p className="text-xs text-amber-600 mt-1">Semua guru sudah memiliki role Wali Kelas.</p>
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

    </div>
    </PermissionGate>
  );
}
