"use client";

import React, { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useParams } from "next/navigation";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Modal from "@/components/ui/Modal";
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
  const [rolesList, setRolesList] = useState<any[]>([]);

  // Toast notifications state
  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const canRead = hasRole("Super Admin") || hasPermission("classes:read");
  const canCreate = hasRole("Super Admin") || hasPermission("classes:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("classes:update");
  const canDelete = hasRole("Super Admin") || hasPermission("classes:delete");

  // Check write access
  useEffect(() => {
    if (!authLoading && !canUpdate && !canCreate) {
      router.push("/dashboard/major-class");
    }
  }, [authLoading, canUpdate, canCreate, router]);

  // Set page header title
  useEffect(() => {
    setHeaderTitle("Jurusan & Kelas > Edit Kelas");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [majors, setMajors] = useState<any[]>([]);
  const [supervisors, setSupervisors] = useState<any[]>([]);
  const [targetClass, setTargetClass] = useState<any>(null);
  const [classesListForRelation, setClassesListForRelation] = useState<any[]>([]);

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
        const mappedSupervisors = (supervisorsRes.data?.data || []).map((s: any) => {
          const u = usersData.find((user: any) => user.id === s.user_id);
          return { ...s, roles: u?.roles || [] };
        });
        setSupervisors(mappedSupervisors);
        
        const resolvedClass = classRes.data || null;
        setTargetClass(resolvedClass);

        const relationClasses = relationClassesRes.data?.data?.data || relationClassesRes.data?.data || [];
        setClassesListForRelation(relationClasses);

        if (resolvedClass) {
          setLevel(String(resolvedClass.level || ""));
          setName(resolvedClass.name || "");
          
          const foundClass = relationClasses.find((c: any) => String(c.id) === String(classId));
          if (foundClass) {
            setMajorId(foundClass.major?.id ? String(foundClass.major.id) : "");
            setHomeroomTeacherId(foundClass.homeroom_teacher?.id ? String(foundClass.homeroom_teacher.id) : "");
          } else {
            setMajorId(resolvedClass.major?.id ? String(resolvedClass.major.id) : "");
            setHomeroomTeacherId(resolvedClass.homeroom_teacher?.id ? String(resolvedClass.homeroom_teacher.id) : "");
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
      showToast("Tingkat Kelas Wajib", "Silakan pilih tingkat kelas (12/13).", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }
    if (!name.trim()) {
      showToast("Nama Kelas Wajib", "Silakan masukkan nama kelompok kelas.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }
    if (!majorId) {
      showToast("Jurusan Wajib", "Silakan pilih program keahlian (jurusan) kelas.", "error");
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
      router.push("/dashboard/major-class");
    } catch (err: any) {
                  isSavingRef.current = false;
      setIsSaving(false);
      console.error("Gagal memperbarui kelas:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat menyimpan data.");
      showToast("Gagal Menyimpan", errorText, "error");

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
      showToast("Error", "Role Wali Kelas tidak ditemukan di sistem.", "error");
      return;
    }

    const targetSupervisor = supervisors.find(s => s.id.toString() === selectedUserToAssign);
    if (!targetSupervisor?.user_id) {
      showToast("Error", "ID Pengguna tidak valid.", "error");
      return;
    }

    setIsAssigningRole(true);
    try {
      const existingRoles = targetSupervisor.roles || [];
      const roleIdsToKeep = rolesList
        .filter(r => existingRoles.includes(r.name))
        .map(r => r.id);
      
      const payload: any = {
        role_ids: [...roleIdsToKeep, wkRole.id]
      };
      
      if (targetSupervisor.employee_number) {
        payload.nip = targetSupervisor.employee_number;
      }

      await api.put(`/v1/system/users/${targetSupervisor.user_id}`, payload);
      showToast("Berhasil", "Role Wali Kelas berhasil ditambahkan kepada pengguna.", "success");
      
      setHomeroomTeacherId(targetSupervisor.id.toString());
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");
      
      // Auto-refresh metadata
      api.get("/v1/system/users", { params: { per_page: 1000 } }).then(usersRes => {
        const usersData = usersRes.data?.data?.data || usersRes.data?.data || [];
        setSupervisors(prev => prev.map(s => {
          const u = usersData.find((user: any) => user.id === s.user_id);
          return { ...s, roles: u?.roles || [] };
        }));
      });
    } catch (err: any) {
      console.error(err);
      showToast("Gagal", "Terjadi kesalahan saat menugaskan role.", "error");
    } finally {
      setIsAssigningRole(false);
    }
  };

  const eligibleSupervisors = supervisors.filter(s => s.roles?.includes("Wali Kelas"));
  const ineligibleSupervisors = supervisors.filter(s => !s.roles?.includes("Wali Kelas"));

  const isLoading = isMajorsLoading || isSupervisorsLoading || isClassLoading;

  if (authLoading || isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-200">
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={2000}
      />

      {/* Header bar */}
      <SubpageHeader
        title={`Edit Rombel Kelas #${classId}`}
        subtitle="Perbarui data kelompok rombongan belajar siswa."
        backUrl="/dashboard/major-class"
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
              ...majors.map((m: any) => ({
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
              {eligibleSupervisors.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.employee_number ? `${s.full_name} (${s.employee_number})` : s.full_name}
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
              onClick={() => router.push("/dashboard/major-class")}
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
              {ineligibleSupervisors.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} {s.employee_number ? `(${s.employee_number})` : ""}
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
  );
}
