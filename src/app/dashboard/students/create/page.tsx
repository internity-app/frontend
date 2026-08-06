"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { studentProfileSchema, StudentProfileInput } from "@/schemas";
import { Users, Save } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuth } from "@/context/AuthContext";

import { useLayout } from "@/context/LayoutContext";
import { studentService, academicService, guardianService } from "@/services";
import { ClassItem, Guardian, Major } from "@/types";
import { GENDER_OPTIONS } from "@/constants";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export default function CreateStudentPage() {
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { hasPermission } = useAuth();
  const canCreate = hasPermission("students:create");

  useEffect(() => {
    setHeaderTitle("Tambah Siswa Baru");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [majorList, setMajorList] = useState<Major[]>([]);
  const [classList, setClassList] = useState<ClassItem[]>([]);
  const [guardianList, setGuardianList] = useState<Guardian[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<StudentProfileInput>({
    resolver: zodResolver(studentProfileSchema),
    defaultValues: {
      username: "",
      full_name: "",
      email: "",
      phone_number: "",
      password: "",
      student_number: "",
      gender: "L",
      major_id: "",
      class_id: "",
      guardian_id: "",
      is_active: true,
    },
  });

  const selectedMajorId = watch("major_id");

  useEffect(() => {
    let isMounted = true;
    const fetchOptions = async () => {
      try {
        const [majorRes, classRes, guardianRes] = await Promise.all([
          academicService.getMajors({ per_page: 20 }),
          academicService.getClasses({ per_page: 20 }),
          guardianService.getGuardians({ per_page: 20 }),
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

  const onSubmit = async (data: StudentProfileInput) => {
    try {
      setIsSubmitting(true);
      const payload = {
        username: data.username.trim(),
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        phone_number: data.phone_number?.trim() || undefined,
        password: data.password || "",
        student_number: data.student_number.trim(),
        class_id: Number(data.class_id),
        guardian_id: data.guardian_id ? Number(data.guardian_id) : undefined,
        status: data.is_active ? "Active" : "Graduated",
      };

      await studentService.createStudent(payload);
      sessionStorage.setItem("alert_message_success", `Siswa '${data.full_name.trim()}' berhasil ditambahkan.`);
      router.push("/dashboard/students");
    } catch (err: unknown) {
      console.error("Gagal membuat siswa:", err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const majorOptions = [
    { value: "", label: "-- Pilih Jurusan Siswa --" },
    ...majorList.map((m) => ({
      value: String(m.id),
      label: m.code ? `${m.name} (${m.code})` : m.name,
    })),
  ];

  const filteredClasses = selectedMajorId
    ? classList.filter((c) => (c.major_id ? c.major_id === Number(selectedMajorId) : c.major?.id === Number(selectedMajorId)))
    : [];

  const classOptions = [
    {
      value: "",
      label: !selectedMajorId
        ? "-- Pilih Jurusan Terlebih Dahulu --"
        : filteredClasses.length === 0
        ? "-- Tidak ada kelas di jurusan ini --"
        : "-- Pilih Kelas Siswa --",
    },
    ...filteredClasses.map((c) => ({ value: String(c.id), label: c.name })),
  ];

  const guardianOptions = [
    { value: "", label: "-- Tanpa Wali Murid (Opsional) --" },
    ...guardianList.map((g) => ({
      value: String(g.id),
      label: `${g.full_name || g.user?.full_name} (${g.relationship || "Wali"})`,
    })),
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
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="NIS / NISN Siswa *"
                id="student_number"
                {...register("student_number")}
                error={errors.student_number?.message}
                placeholder="Contoh: 10293847"
              />

              <Input
                label="Username Login *"
                id="username"
                {...register("username")}
                error={errors.username?.message}
                placeholder="Contoh: ahmad_siswa"
              />

              <Input
                label="Nama Lengkap Siswa *"
                id="full_name"
                {...register("full_name")}
                error={errors.full_name?.message}
                placeholder="Contoh: Ahmad Siswa Pratama"
              />

              <Input
                label="Email Siswa *"
                type="email"
                id="email"
                {...register("email")}
                error={errors.email?.message}
                placeholder="ahmad@siswa.belajar.id"
              />

              <Select
                label="Jenis Kelamin *"
                id="gender"
                value={watch("gender")}
                onChange={(e) => setValue("gender", e.target.value as "L" | "P")}
                options={GENDER_OPTIONS}
                error={errors.gender?.message}
              />

              <Input
                label="Nomor Telepon / WhatsApp"
                id="phone_number"
                {...register("phone_number")}
                error={errors.phone_number?.message}
                placeholder="081234567890"
              />

              <Input
                label="Kata Sandi Login *"
                type="password"
                id="password"
                {...register("password")}
                error={errors.password?.message}
                placeholder="Minimal 6 karakter"
              />

              <Select
                label="Pilih Jurusan Siswa *"
                id="major_id"
                value={selectedMajorId}
                onChange={(e) => {
                  setValue("major_id", e.target.value);
                  setValue("class_id", "");
                }}
                options={majorOptions}
                error={errors.major_id?.message}
              />

              <Select
                label="Pilih Kelas Siswa *"
                id="class_id"
                value={watch("class_id")}
                onChange={(e) => setValue("class_id", e.target.value)}
                options={classOptions}
                disabled={!selectedMajorId}
                error={errors.class_id?.message}
              />

              <Select
                label="Wali Murid / Orang Tua"
                id="guardian_id"
                value={watch("guardian_id")}
                onChange={(e) => setValue("guardian_id", e.target.value)}
                options={guardianOptions}
                error={errors.guardian_id?.message}
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-border pt-5">
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/students")}>
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button type="submit" variant="solid" isLoading={isSubmitting} className="gap-2 cursor-pointer">
                  <Save size={16} />
                  Simpan Data Siswa
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
