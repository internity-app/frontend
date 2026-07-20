"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
  const queryClient = useQueryClient();
  const classId = params.id as string;

  // Form States
  const [level, setLevel] = useState("");
  const [name, setName] = useState("");
  const [majorId, setMajorId] = useState("");
  const [homeroomTeacherId, setHomeroomTeacherId] = useState("");
  
  const [isSaving, setIsSaving] = useState(false);

  // Toast notifications state
  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  // Check write access
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("classes:create");
      if (!allowed) {
        router.push("/dashboard/major-class");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Set page header title
  useEffect(() => {
    setHeaderTitle("Jurusan & Kelas > Edit Kelas");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // ==========================================
  //  TANSTACK QUERY INTEGRATION
  // ==========================================

  // 1. Fetch all majors for dropdown (cached)
  const { data: majors = [], isLoading: isMajorsLoading } = useQuery({
    queryKey: ["allMajors"],
    queryFn: async () => {
      const res = await api.get("/v1/school/majors", {
        params: { per_page: 100 }
      });
      return res.data.data || [];
    },
    enabled: !authLoading
  });

  // 2. Fetch all school supervisors (teachers) for homeroom dropdown (cached)
  const { data: supervisors = [], isLoading: isSupervisorsLoading } = useQuery({
    queryKey: ["allSupervisors"],
    queryFn: async () => {
      const res = await api.get("/v1/school/supervisors", {
        params: { per_page: 100 }
      });
      return res.data.data || [];
    },
    enabled: !authLoading
  });

  // 3. Fetch specific class detail
  const { data: targetClass = null, isLoading: isClassLoading } = useQuery({
    queryKey: ["classDetail", classId],
    queryFn: async () => {
      if (!classId) return null;
      const res = await api.get(`/v1/school/classes/${classId}`);
      return res.data || null;
    },
    enabled: !authLoading && !!classId
  });

  // 4. Fetch classes list to get loaded relations as fallback
  const { data: classesListForRelation = [] } = useQuery({
    queryKey: ["classesForRelation"],
    queryFn: async () => {
      const res = await api.get("/v1/school/classes", {
        params: { per_page: 500 }
      });
      return res.data?.data || res.data || [];
    },
    enabled: !authLoading
  });

  // Sync form states from class query data
  useEffect(() => {
    if (targetClass) {
      setLevel(String(targetClass.level || ""));
      setName(targetClass.name || "");
      
      const foundClass = classesListForRelation.find((c: any) => String(c.id) === String(classId));
      if (foundClass) {
        setMajorId(foundClass.major?.id ? String(foundClass.major.id) : "");
        setHomeroomTeacherId(foundClass.homeroom_teacher?.id ? String(foundClass.homeroom_teacher.id) : "");
      } else {
        setMajorId(targetClass.major?.id ? String(targetClass.major.id) : "");
        setHomeroomTeacherId(targetClass.homeroom_teacher?.id ? String(targetClass.homeroom_teacher.id) : "");
      }
    }
  }, [targetClass, classesListForRelation, classId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!level) {
      showToast("Tingkat Kelas Wajib", "Silakan pilih tingkat kelas (12/13).", "error");
      return;
    }
    if (!name.trim()) {
      showToast("Nama Kelas Wajib", "Silakan masukkan nama kelompok kelas.", "error");
      return;
    }
    if (!majorId) {
      showToast("Jurusan Wajib", "Silakan pilih program keahlian (jurusan) kelas.", "error");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        level: parseInt(level),
        name: name.trim(),
        major_id: parseInt(majorId),
        homeroom_teacher_id: homeroomTeacherId ? parseInt(homeroomTeacherId) : null
      };

      await api.put(`/v1/school/classes/${classId}`, payload);
      
      showToast("Kelas Diperbarui", `Kelompok kelas '${name}' berhasil disimpan.`, "success");
      
      // Invalidate classes list & detail query cache
      queryClient.invalidateQueries({ queryKey: ["classes"] });
      queryClient.invalidateQueries({ queryKey: ["classDetail", classId] });
      queryClient.invalidateQueries({ queryKey: ["allClassesGlobal"] });

      // Redirect back after short delay
      setTimeout(() => {
        router.push("/dashboard/major-class");
      }, 1000);
    } catch (err: any) {
      console.error("Gagal memperbarui kelas:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat menyimpan data.");
      showToast("Gagal Menyimpan", errorText, "error");
    } finally {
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
