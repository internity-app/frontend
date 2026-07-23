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
import { Save, ArrowLeft, RefreshCw, GraduationCap } from "lucide-react";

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

        const [majorsRes, supervisorsRes, classRes, relationClassesRes] = await Promise.all([
          api.get("/v1/school/majors", { params: { per_page: 10 } }),
          api.get("/v1/school/supervisors", { params: { per_page: 10 } }),
          api.get(`/v1/school/classes/${classId}`),
          api.get("/v1/school/classes", { params: { per_page: 10 } })
        ]);

        if (!isMounted) return;

        setMajors(majorsRes.data?.data?.data || majorsRes.data?.data || []);
        setSupervisors(supervisorsRes.data?.data || []);
        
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
      <div className="flex items-center gap-4 bg-white border border-zinc-200 p-5 rounded-lg shadow-sm">
        <button
          onClick={() => router.push("/dashboard/major-class")}
          className="rounded-md border border-zinc-200 bg-white p-2.5 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
          title="Kembali ke Setup"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="space-y-0.5">
          <h2 className="text-base md:text-xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <GraduationCap size={20} className="text-zinc-500" />
            Edit Rombel Kelas #{classId}
          </h2>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Perbarui data kelompok rombongan belajar siswa.
          </p>
        </div>
      </div>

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

          <Select
            label="Wali Kelas"
            id="class_homeroom_teacher"
            value={homeroomTeacherId}
            onChange={(e) => setHomeroomTeacherId(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Wali Kelas --" },
              ...supervisors.map((s: any) => ({
                value: String(s.id),
                label: s.employee_number 
                  ? `${s.full_name} (${s.employee_number})` 
                  : s.full_name
              }))
            ]}
          />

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

    </div>
  );
}
