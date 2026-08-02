"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Users, Save } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useLayout } from "@/context/LayoutContext";
import { studentService, academicService, guardianService } from "@/services";
import { ClassItem, Guardian, Major, CreateStudentPayload } from "@/types";

export default function CreateStudentPage() {
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Tambah Siswa Baru");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [formData, setFormData] = useState<CreateStudentPayload>({
    username: "",
    full_name: "",
    email: "",
    phone_number: "",
    password: "",
    student_number: "",
    class_id: 0,
    guardian_id: null,
    status: "Active",
  });

  const [selectedMajorId, setSelectedMajorId] = useState<number | "">("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [majorList, setMajorList] = useState<Major[]>([]);
  const [classList, setClassList] = useState<ClassItem[]>([]);
  const [guardianList, setGuardianList] = useState<Guardian[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchOptions = async () => {
      try {
        const [majorRes, classRes, guardianRes] = await Promise.all([
          academicService.getMajors({ per_page: 20 }),
          academicService.getClasses({ per_page: 10 }),
          guardianService.getGuardians({ per_page: 10 }),
        ]);

        if (!isMounted) return;
        const majors = majorRes.data?.data || majorRes.data || [];
        const classes = classRes.data?.data || classRes.data || [];
        const guardians = guardianRes.data?.data || guardianRes.data || [];

        setMajorList(Array.isArray(majors) ? majors : []);
        setClassList(Array.isArray(classes) ? classes : []);
        setGuardianList(Array.isArray(guardians) ? guardians : []);
      } catch (err) {
        console.error("Gagal memuat opsi form:", err);
      }
    };

    fetchOptions();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleMajorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value ? Number(e.target.value) : "";
    setSelectedMajorId(val);
    // Reset class_id when major changes
    setFormData((prev: CreateStudentPayload) => ({
      ...prev,
      class_id: 0,
    }));
    if (errors.class_id || errors.major_id) {
      setErrors((prev: Record<string, string>) => ({
        ...prev,
        class_id: "",
        major_id: "",
      }));
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev: CreateStudentPayload) => ({
      ...prev,
      [name]: name === "class_id" ? Number(value) : (name === "guardian_id" ? (value ? Number(value) : null) : value),
    }));
    if (errors[name]) {
      setErrors((prev: Record<string, string>) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Basic validation
    const newErrors: Record<string, string> = {};
    if (!formData.student_number) newErrors.student_number = "NIS / NISN wajib diisi";
    if (!formData.username) newErrors.username = "Username wajib diisi";
    if (!formData.full_name) newErrors.full_name = "Nama lengkap wajib diisi";
    if (!formData.email) newErrors.email = "Email wajib diisi";
    if (!formData.password || formData.password.length < 8) newErrors.password = "Kata sandi minimal 8 karakter";
    if (!selectedMajorId) newErrors.major_id = "Pilih jurusan terlebih dahulu";
    if (!formData.class_id) newErrors.class_id = "Pilih kelas siswa";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      await studentService.createStudent(formData);
      router.push("/dashboard/students");
    } catch (err: unknown) {
      console.error("Gagal membuat siswa:", err);
      const axiosErr = err as { response?: { data?: { errors?: Record<string, string[]>; message?: string } } };
      const serverErr = axiosErr.response?.data?.errors;
      if (serverErr && typeof serverErr === "object") {
        const formatted: Record<string, string> = {};
        Object.keys(serverErr).forEach((k) => {
          const fieldErrors = serverErr[k];
          if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
            formatted[k] = fieldErrors[0];
          }
        });
        setErrors(formatted);
      } else {
        setErrors({ form: axiosErr.response?.data?.message || "Terjadi kesalahan saat menyimpan siswa." });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const majorOptions = [
    { value: "", label: "-- Pilih Jurusan Siswa --" },
    ...majorList.map((m) => ({
      value: m.id,
      label: m.code ? `${m.name} (${m.code})` : m.name,
    })),
  ];

  // Filter classes based on selected major
  const filteredClasses = selectedMajorId
    ? classList.filter((c) => (c.major_id ? c.major_id === Number(selectedMajorId) : c.major?.id === Number(selectedMajorId)))
    : [];

  const classOptions = [
    {
      value: 0,
      label: !selectedMajorId
        ? "-- Pilih Jurusan Terlebih Dahulu --"
        : filteredClasses.length === 0
        ? "-- Tidak ada kelas di jurusan ini --"
        : "-- Pilih Kelas Siswa --",
    },
    ...filteredClasses.map((c) => ({ value: c.id, label: c.name })),
  ];

  const guardianOptions = [
    { value: "", label: "-- Tanpa Wali Murid (Opsional) --" },
    ...guardianList.map((g) => ({
      value: g.id,
      label: `${g.full_name || g.user?.full_name} (${g.relationship || "Wali"})`,
    })),
  ];

  const statusOptions = [
    { value: "Active", label: "Aktif" },
    { value: "Graduated", label: "Lulus" },
    { value: "Transferred", label: "Pindah" },
    { value: "Dropped", label: "Keluar" },
  ];

  return (
    <PermissionGate permission="students:create">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Siswa Baru"
          subtitle="Daftarkan siswa baru ke dalam sistem portal PKL sekolah."
          backUrl="/dashboard/students"
          icon={Users}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-5">
            {errors.form && (
              <div className="mb-5 p-3.5 bg-[#FBEAEA] border border-danger/20 text-danger text-xs rounded-md font-semibold">
                {errors.form}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="NIS / NISN Siswa *"
                name="student_number"
                value={formData.student_number}
                onChange={handleChange}
                placeholder="Contoh: 10293847"
                error={errors.student_number}
              />

              <Input
                label="Username Login *"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="Contoh: ahmad_siswa"
                error={errors.username}
              />

              <Input
                label="Nama Lengkap Siswa *"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                placeholder="Contoh: Ahmad Siswa Pratama"
                error={errors.full_name}
              />

              <Input
                label="Email Siswa *"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="ahmad@siswa.belajar.id"
                error={errors.email}
              />

              <Input
                label="Nomor Telepon / WhatsApp"
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                placeholder="081234567890"
                error={errors.phone_number}
              />

              <Input
                label="Kata Sandi Login *"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimal 8 karakter"
                error={errors.password}
              />

              <Select
                label="Pilih Jurusan Siswa *"
                name="major_id"
                options={majorOptions}
                value={selectedMajorId}
                onChange={handleMajorChange}
                error={errors.major_id}
              />

              <Select
                label="Pilih Kelas Siswa *"
                name="class_id"
                options={classOptions}
                value={formData.class_id}
                onChange={handleChange}
                disabled={!selectedMajorId}
                error={errors.class_id}
              />

              <Select
                label="Wali Murid / Orang Tua"
                name="guardian_id"
                options={guardianOptions}
                value={formData.guardian_id || ""}
                onChange={handleChange}
                error={errors.guardian_id}
              />

              <Select
                label="Status Keaktifan Siswa"
                name="status"
                options={statusOptions}
                value={formData.status}
                onChange={handleChange}
                error={errors.status}
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-border pt-5">
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/students")}>
                Batal
              </Button>
              <Button type="submit" variant="solid" isLoading={isSubmitting} className="gap-2">
                <Save size={16} />
                Simpan Data Siswa
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
