"use client";

import { useEffect, useState, useCallback, useMemo, use } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { studentProfileSchema, StudentProfileInput } from "@/schemas";
import { Users, Save, RefreshCw } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";

import { ClassItem, Major } from "@/types";

import { useMonitoringStudentDetailQuery } from "@/hooks/queries/useMonitoringQueries";
import { useUpdateMonitoringStudentMutation } from "@/hooks/mutations/useMonitoringMutations";
import { useMajorsQuery, useClassesQuery } from "@/hooks/queries/useMajorClassQueries";
import { useGuardiansQuery } from "@/hooks/queries/useGuardianQueries";

export default function EditStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const studentId = resolvedParams.id;
  const router = useRouter();

  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission("students:update");

  const { data: studentData, isLoading: isStudentLoading } = useMonitoringStudentDetailQuery(studentId);
  const { data: majorsQueryResult, isLoading: isMajorsLoading } = useMajorsQuery({ per_page: 50 });
  const { data: classesQueryResult, isLoading: isClassesLoading } = useClassesQuery({ per_page: 50 });
  const { data: guardiansQueryResult } = useGuardiansQuery({ per_page: 20 });
  const updateStudentMutation = useUpdateMonitoringStudentMutation();

  const majorList: Major[] = useMemo(() => majorsQueryResult?.data || [], [majorsQueryResult?.data]);
  const classList: ClassItem[] = useMemo(() => classesQueryResult?.data || [], [classesQueryResult?.data]);
  const guardiansList = useMemo(() => guardiansQueryResult?.data || [], [guardiansQueryResult?.data]);
  const [guardianLabelState, setGuardianLabel] = useState("");
  const guardianLabel = guardianLabelState || studentData?.guardian?.full_name || "";

  const {
    register,
    handleSubmit,
    setValue,
    control,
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
      major_id: "",
      class_id: "",
      guardian_id: "",
      is_active: true,
    },
  });

  const selectedMajorId = useWatch({ control, name: "major_id" });
  const selectedClassId = useWatch({ control, name: "class_id" });
  const selectedGuardianId = useWatch({ control, name: "guardian_id" });

  const fetchGuardianOptions = useCallback(
    async ({ search: query }: { search: string; per_page?: number }) => {
      const q = query.toLowerCase().trim();
      const filtered = guardiansList.filter((g) => {
        const name = (g.full_name || "").toLowerCase();
        const phone = (g.phone_number || "").toLowerCase();
        return !q || name.includes(q) || phone.includes(q);
      });
      return filtered.map((g) => ({
        value: String(g.id),
        label: g.full_name || "-",
        sublabel: `Hubungan: ${g.relationship || "Wali"} | Telp: ${g.phone_number || "-"}`,
      }));
    },
    [guardiansList]
  );

  // Populate form as soon as studentData is available
  useEffect(() => {
    if (studentData) {
      const studentClassId = studentData.class?.id || 0;
      const studentGuardianId = studentData.guardian?.id || null;

      setValue("student_number", studentData.student_number || "");
      setValue("full_name", studentData.full_name || "");
      setValue("username", studentData.username || "");
      setValue("email", studentData.email || "");
      setValue("phone_number", studentData.phone_number || "");
      setValue("class_id", studentClassId ? String(studentClassId) : "");
      setValue("guardian_id", studentGuardianId ? String(studentGuardianId) : "");
      setValue("is_active", studentData.status !== "Graduated");

      if (studentData.guardian) {
        setValue("guardian_id", String(studentData.guardian.id));
      }

      const mId = studentData.class?.major?.id;
      if (mId) {
        setValue("major_id", String(mId));
      }
    }
  }, [studentData, setValue]);

  const onSubmit = async (data: StudentProfileInput) => {
    try {
      await updateStudentMutation.mutateAsync({
        id: studentId,
        payload: {
          username: data.username.trim(),
          student_number: data.student_number.trim(),
          full_name: data.full_name.trim(),
          email: data.email.trim(),
          phone_number: data.phone_number ? data.phone_number.trim() : undefined,
          class_id: Number(data.class_id),
          guardian_id: data.guardian_id && data.guardian_id !== "" ? Number(data.guardian_id) : null,
          status: data.is_active ? "Active" : "Graduated",
          ...(data.password && data.password.trim() ? { password: data.password.trim() } : {}),
        },
      });

      router.push("/dashboard/school/students");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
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
    ? classList.filter((c) => String(c.major_id || c.major?.id) === selectedMajorId)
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

  const isLoadingPage = isStudentLoading || isMajorsLoading || isClassesLoading;

  if (isLoadingPage) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={32} className="text-teal animate-spin" />
        <span className="text-sm font-semibold text-text-muted">Memuat data siswa...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/students">
      <div className="w-full space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Data Siswa"
          subtitle="Perbarui profil, NISN, jurusan, kelas, dan data orang tua siswa."
          backUrl="/dashboard/school/students"
          icon={Users}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-2xs">
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="NIS Siswa *"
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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
            </div>

            <Input
              label="Nomor Telepon / WhatsApp"
              id="phone_number"
              {...register("phone_number")}
              error={errors.phone_number?.message}
              placeholder="081234567890"
            />

            <div className="col-span-1 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="Kata Sandi Baru (Kosongkan jika tidak diubah)"
                type="password"
                id="password"
                {...register("password")}
                error={errors.password?.message}
                placeholder="Password baru minimal 6 karakter"
              />

              <Input
                label="Konfirmasi Kata Sandi"
                type="password"
                id="password_confirmation"
                {...register("password_confirmation")}
                error={errors.password_confirmation?.message}
                placeholder="Ulangi kata sandi"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                value={selectedClassId || ""}
                onChange={(e) => setValue("class_id", e.target.value)}
                options={classOptions}
                disabled={!selectedMajorId}
                error={errors.class_id?.message}
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-text-muted mb-1">
                Wali Murid / Orang Tua (Opsional)
              </label>
              <AsyncSelect
                placeholder="Ketik nama / email wali murid..."
                value={selectedGuardianId || ""}
                initialLabel={guardianLabel}
                onChange={(val, opt) => {
                  setValue("guardian_id", val);
                  setGuardianLabel(opt?.label || "");
                }}
                fetchOptions={fetchGuardianOptions}
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-border pt-5">
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/school/students")} disabled={updateStudentMutation.isPending}>
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button type="submit" variant="solid" isLoading={updateStudentMutation.isPending} className="gap-2 cursor-pointer">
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
