"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { classFormSchema, ClassFormInput } from "@/schemas";

import { useAuthStore } from "@/stores/useAuthStore";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { ROLE_IDS } from "@/constants";
import { Major } from "@/types";
import { GraduationCap, Save, X, RefreshCw } from "lucide-react";
import { useMajorsQuery, useSupervisorsQuery } from "@/hooks/queries/useMajorClassQueries";
import { useCreateClassMutation } from "@/hooks/mutations/useMajorClassMutations";

export default function CreateClassPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const [homeroomTeacherLabel, setHomeroomTeacherLabel] = useState("");
  const canCreate = hasPermission("classes:create");

  const { data: majorsQueryResult, isLoading: isMajorsLoading } = useMajorsQuery({ per_page: 50 });
  const createClassMutation = useCreateClassMutation();

  const { data: rawSupervisors = [] } = useSupervisorsQuery({ role_id: ROLE_IDS.WALI_KELAS });
  const majors = majorsQueryResult?.data || [];

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<ClassFormInput>({
    resolver: zodResolver(classFormSchema),
    defaultValues: {
      level: "",
      name: "",
      major_id: "",
      homeroom_teacher_id: "",
    },
  });

  const homeroomTeacherId = useWatch({ control, name: "homeroom_teacher_id" });

  const fetchTeacherOptions = useCallback(
    async ({ search: query }: { search: string }) => {
      const q = query.toLowerCase().trim();
      const filtered = rawSupervisors.filter((s) => {
        const name = (s.full_name || s.user?.full_name || "").toLowerCase();
        const nip = (s.employee_number || "").toLowerCase();
        return !q || name.includes(q) || nip.includes(q);
      });
      return filtered.slice(0, 20).map((s) => ({
        value: String(s.id),
        label: s.full_name || s.user?.full_name || "Guru",
        sublabel: s.employee_number ? `NIP: ${s.employee_number}` : undefined,
      }));
    },
    [rawSupervisors]
  );

  const onSubmit = async (data: ClassFormInput) => {
    try {
      await createClassMutation.mutateAsync({
        level: data.level,
        name: data.name.trim().toUpperCase(),
        major_id: parseInt(data.major_id),
        homeroom_teacher_id: data.homeroom_teacher_id ? parseInt(data.homeroom_teacher_id) : null,
      });

      router.push("/dashboard/school/majors-classes");
    } catch {
      // Error handled by mutation toast
    }
  };

  if (isMajorsLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-text-muted">
        <RefreshCw size={24} className="text-teal animate-spin" />
        <span className="text-xs font-medium">Memuat data jurusan...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/school/majors-classes">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Kelas Baru"
          subtitle="Daftarkan kelas siswa baru."
          backUrl="/dashboard/school/majors-classes"
          icon={GraduationCap}
        />

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Select
              label="Tingkat Kelas *"
              id="class_level"
              {...register("level")}
              error={errors.level?.message}
              options={[
                { value: "", label: "-- Pilih Tingkat --" },
                { value: "12", label: "Kelas 12" },
                { value: "13", label: "Kelas 13" },
              ]}
            />

            <Select
              label="Jurusan *"
              id="class_major_id"
              {...register("major_id")}
              error={errors.major_id?.message}
              options={[
                { value: "", label: "-- Pilih Jurusan --" },
                ...majors.map((m: Major) => ({
                  value: String(m.id),
                  label: `${m.name} (${m.code})`,
                })),
              ]}
            />

            <Input
              label="Nama Kelas *"
              id="class_name"
              placeholder="Contoh: RPL 1, TKJ 2, AKL 3"
              {...register("name")}
              error={errors.name?.message}
            />

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy mb-1">
                Wali Kelas
              </label>
              <AsyncSelect
                placeholder="Ketik nama Wali Kelas..."
                value={homeroomTeacherId || ""}
                initialLabel={homeroomTeacherLabel}
                onChange={(val, opt) => {
                  setValue("homeroom_teacher_id", val, { shouldValidate: true });
                  setHomeroomTeacherLabel(opt?.label || "");
                }}
                fetchOptions={fetchTeacherOptions}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/school/majors-classes")}
                disabled={createClassMutation.isPending}
              >
                <X size={14} />
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={createClassMutation.isPending}
                  isLoading={createClassMutation.isPending}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Kelas
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
