"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { studentProfileSchema, StudentProfileInput } from "@/schemas";
import { Users, Save } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuth } from "@/context/AuthContext";

import { useLayout } from "@/context/LayoutContext";
import { guardianService } from "@/services";
import { ClassItem, Guardian, Major } from "@/types";
import { GENDER_OPTIONS } from "@/constants";
import { useMajorsQuery, useClassesQuery } from "@/hooks/queries/useMajorClassQueries";
import { useCreateStudentMutation } from "@/hooks/mutations/useStudentMutations";

export default function CreateStudentPage() {
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { hasPermission } = useAuth();
  const canCreate = hasPermission("students:create");

  useEffect(() => {
    setHeaderTitle("Tambah Siswa Baru");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const { data: majorsQueryResult } = useMajorsQuery({ per_page: 50 });
  const { data: classesQueryResult } = useClassesQuery({ per_page: 50 });
  const createStudentMutation = useCreateStudentMutation();

  const majorList: Major[] = majorsQueryResult?.data || [];
  const classList: ClassItem[] = classesQueryResult?.data || [];
  const [guardianLabel, setGuardianLabel] = useState("");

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

  const fetchGuardianOptions = useCallback(async (query: string) => {
    try {
      const res = await guardianService.getGuardians({ search: query, per_page: 50 });
      const raw = res.data?.data || res.data || [];
      const list = Array.isArray(raw) ? (raw as Guardian[]) : [];
      return list.map((g) => ({
        value: String(g.id),
        label: g.full_name || g.user?.full_name || "Wali Murid",
        sublabel: `Hubungan: ${g.relationship || "Wali"} | Telp: ${g.phone_number || g.user?.phone_number || "-"}`,
      }));
    } catch (err) {
      console.error("Gagal pencarian wali murid:", err);
      return [];
    }
  }, []);

  const onSubmit = async (data: StudentProfileInput) => {
    try {
      await createStudentMutation.mutateAsync({
        username: data.username.trim(),
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        phone_number: data.phone_number?.trim() || undefined,
        password: data.password || "",
        student_number: data.student_number.trim(),
        class_id: Number(data.class_id),
        guardian_id: data.guardian_id ? Number(data.guardian_id) : undefined,
        status: data.is_active ? "Active" : "Graduated",
      });

      router.push("/dashboard/students");
    } catch (err: unknown) {
      console.error("Gagal membuat siswa:", err);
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
    ? classList.filter((c) => (c.major_id ? String(c.major_id) === selectedMajorId : String(c.major?.id) === selectedMajorId))
    : classList;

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

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/students">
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

              <div>
                <label className="block text-xs font-medium uppercase tracking-[0.03em] text-text-muted mb-1">
                  Wali Murid / Orang Tua (Opsional)
                </label>
                <AsyncSelect
                  placeholder="Ketik nama / email wali murid..."
                  value={watch("guardian_id") || ""}
                  initialLabel={guardianLabel}
                  onChange={(val, opt) => {
                    setValue("guardian_id", val);
                    setGuardianLabel(opt?.label || "");
                  }}
                  fetchOptions={fetchGuardianOptions}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-border pt-5">
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/students")} disabled={createStudentMutation.isPending}>
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button type="submit" variant="solid" isLoading={createStudentMutation.isPending} className="gap-2 cursor-pointer">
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
