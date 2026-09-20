"use client";

import { useState, useEffect, use } from "react";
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
import { useClassDetailQuery } from '@/hooks/queries/school/classesQueries';
import { useMajorsQuery } from '@/hooks/queries/school/majorsQueries';
import { useSupervisorOptionsFetcher } from '@/hooks/queries/school/schoolSupervisorsQueries';
import { useUpdateClassMutation } from '@/hooks/mutations/school/classesMutations';

export default function EditClassPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const classId = Number(resolvedParams.id || 0);

  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const [homeroomTeacherLabelState, setHomeroomTeacherLabel] = useState("");
  const { data: targetClass, isLoading: isClassLoading } = useClassDetailQuery(classId);
  const homeroomTeacherLabel = homeroomTeacherLabelState || targetClass?.homeroom_teacher?.full_name || "";

  const canUpdate = hasPermission("classes:update");
  const { data: majorsQueryResult } = useMajorsQuery({ per_page: 50 });
  const updateClassMutation = useUpdateClassMutation();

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
      major_id: 0,
      homeroom_teacher_id: undefined,
    },
  });

  const homeroomTeacherId = useWatch({ control, name: "homeroom_teacher_id" });
  const watchedMajorId = useWatch({ control, name: "major_id" });

  useEffect(() => {
    if (targetClass && majors.length > 0) {
      setValue("level", String(targetClass.level ?? ""));
      setValue("name", targetClass.name ?? "");
      const mId = targetClass.major?.id || targetClass.major_id;
      setValue("major_id", mId ? Number(mId) : 0, { shouldValidate: true });

      const teacherObj = targetClass.homeroom_teacher;
      const teacherVal = teacherObj?.id || targetClass.homeroom_teacher_id;
      setValue("homeroom_teacher_id", teacherVal ? Number(teacherVal) : undefined);
    }
  }, [targetClass, majors.length, setValue]);

  const fetchTeacherOptions = useSupervisorOptionsFetcher({ role_id: ROLE_IDS.WALI_KELAS });

  const onSubmit = async (data: ClassFormInput) => {
    try {
      await updateClassMutation.mutateAsync({
        id: classId,
        payload: {
          level: data.level,
          name: data.name.trim().toUpperCase(),
          major_id: data.major_id,
          homeroom_teacher_id: data.homeroom_teacher_id || null,
        },
      });

      router.push("/dashboard/school/majors-classes");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  if (isClassLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-slate-500">
        <RefreshCw size={24} className="text-teal-internity animate-spin" />
        <span className="text-xs font-medium">Memuat data kelas...</span>
      </div>
    );
  }

  if (!targetClass) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <p className="text-slate-500 font-semibold text-xs">Kelas tidak ditemukan atau telah dihapus.</p>
        <Button variant="outline" onClick={() => router.push("/dashboard/school/majors-classes")}>
          Kembali ke Daftar Kelas
        </Button>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/majors-classes">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Edit Kelas #${classId}`}
          subtitle="Perbarui data tingkat, wali kelas, dan jurusan."
          backUrl="/dashboard/school/majors-classes"
          icon={GraduationCap}
        />

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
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
              label="Jurusan Penampung *"
              id="class_major_id"
              value={watchedMajorId ? String(watchedMajorId) : ""}
              onChange={(e) => setValue("major_id", Number(e.target.value) || 0)}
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
              <label className="block text-xs font-bold uppercase tracking-wider text-navy-internity mb-1">
                Wali Kelas
              </label>
              <AsyncSelect
                placeholder="Ketik nama Wali Kelas..."
                value={homeroomTeacherId ? String(homeroomTeacherId) : ""}
                initialLabel={homeroomTeacherLabel}
                onChange={(val, opt) => {
                  setValue("homeroom_teacher_id", val ? Number(val) : undefined, { shouldValidate: true });
                  setHomeroomTeacherLabel(opt?.label || "");
                }}
                fetchOptions={fetchTeacherOptions}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-200">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/school/majors-classes")}
                disabled={updateClassMutation.isPending}
              >
                <X size={14} />
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="teal-internity"
                  disabled={updateClassMutation.isPending}
                  isLoading={updateClassMutation.isPending}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Perubahan
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
