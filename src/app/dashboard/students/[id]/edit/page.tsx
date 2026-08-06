"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { studentProfileSchema, StudentProfileInput } from "@/schemas";
import { Users, Save, RefreshCw } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { studentService, academicService, guardianService } from "@/services";
import { ClassItem, Guardian, Major, Student } from "@/types";
import { GENDER_OPTIONS } from "@/constants";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export default function EditStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const studentId = resolvedParams.id;
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { hasPermission } = useAuth();
  const canUpdate = hasPermission("students:update");

  useEffect(() => {
    setHeaderTitle("Edit Data Siswa");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [majorList, setMajorList] = useState<Major[]>([]);
  const [classList, setClassList] = useState<ClassItem[]>([]);
  const [guardianList, setGuardianList] = useState<Guardian[]>([]);
  const [isLoading, setIsLoading] = useState(true);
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
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [studentRes, majorRes, classRes, guardianRes] = await Promise.all([
          studentService.getStudentById(studentId),
          academicService.getMajors({ per_page: 20 }),
          academicService.getClasses({ per_page: 20 }),
          guardianService.getGuardians({ per_page: 20 }),
        ]);

        if (!isMounted) return;
        const student = (studentRes.data?.data || studentRes.data) as Student;
        const majors = majorRes.data?.data || majorRes.data || [];
        const classes = classRes.data?.data || classRes.data || [];
        const guardians = guardianRes.data?.data || guardianRes.data || [];

        const loadedClasses = Array.isArray(classes) ? (classes as ClassItem[]) : [];
        setMajorList(Array.isArray(majors) ? (majors as Major[]) : []);
        setClassList(loadedClasses);
        setGuardianList(Array.isArray(guardians) ? (guardians as Guardian[]) : []);

        if (student) {
          const studentClassId = student.class_id || student.class?.id || 0;
          const studentGuardianId = student.guardian_id || student.guardian?.id || null;

          setValue("student_number", student.student_number || "");
          setValue("full_name", student.full_name || student.user?.full_name || "");
          setValue("username", student.user?.username || "");
          setValue("email", student.email || student.user?.email || "");
          setValue("phone_number", student.phone_number || student.user?.phone_number || "");
          setValue("gender", ((student as unknown as Record<string, unknown>).gender as "L" | "P") || "L");
          setValue("class_id", studentClassId ? String(studentClassId) : "");
          setValue("guardian_id", studentGuardianId ? String(studentGuardianId) : "");
          setValue("is_active", student.status !== "Graduated");

          let targetMajorId: number | "" = "";
          const studentClassRec = student.class as unknown as Record<string, unknown> | undefined;
          if (student.class?.major?.id) {
            targetMajorId = student.class.major.id;
          } else if (studentClassRec?.major_id) {
            targetMajorId = Number(studentClassRec.major_id);
          } else if (studentClassId) {
            const currentClass = loadedClasses.find((c: ClassItem) => c.id === studentClassId);
            if (currentClass) {
              targetMajorId = currentClass.major_id || currentClass.major?.id || "";
            }
          }

          if (targetMajorId) {
            setValue("major_id", String(targetMajorId));
          }
        }
      } catch (err) {
        console.error("Gagal memuat detail siswa:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchData();
    return () => {
      isMounted = false;
    };
  }, [studentId, setValue]);

  const onSubmit = async (data: StudentProfileInput) => {
    try {
      setIsSubmitting(true);
      const payload: Record<string, unknown> = {
        student_number: data.student_number.trim(),
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        phone_number: data.phone_number ? data.phone_number.trim() : null,
        gender: data.gender,
        class_id: Number(data.class_id),
        guardian_id: data.guardian_id ? Number(data.guardian_id) : null,
        status: data.is_active ? "Active" : "Graduated",
      };

      if (data.password) {
        payload.password = data.password;
      }

      await studentService.updateStudent(studentId, payload);
      sessionStorage.setItem("alert_message_success", `Siswa '${data.full_name.trim()}' berhasil diperbarui.`);
      router.push("/dashboard/students");
    } catch (err: unknown) {
      console.error("Gagal memperbarui siswa:", err);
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

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={32} className="text-primary animate-spin" />
        <span className="text-sm font-semibold text-text-muted">Memuat data siswa...</span>
      </div>
    );
  }

  return (
    <PermissionGate permission="students:update">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Data Siswa"
          subtitle="Perbarui profil, NISN, jurusan, kelas, dan data orang tua siswa."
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
                disabled
                id="username"
                {...register("username")}
                className="bg-zinc-50 cursor-not-allowed opacity-80 font-semibold"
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
                label="Kata Sandi Baru (Kosongkan jika tidak diubah)"
                type="password"
                id="password"
                {...register("password")}
                error={errors.password?.message}
                placeholder="Password baru minimal 6 karakter"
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
              <PermissionGate canAccess={canUpdate}>
                <Button type="submit" variant="solid" isLoading={isSubmitting} className="gap-2 cursor-pointer">
                  <Save size={16} />
                  Perbarui Data Siswa
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
