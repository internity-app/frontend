"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { schoolAssessmentTemplateSchema, SchoolAssessmentTemplateInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { Plus, Trash2, BookOpen } from "lucide-react";
import { ROLE_IDS } from "@/constants";
import { Major } from "@/types";
import { useCreateSchoolTemplateMutation } from '@/hooks/mutations/school/assessmentTemplatesMutations';
import { useMajorsQuery } from '@/hooks/queries/school/majorsQueries';

export default function CreateSchoolAssessmentTemplatePage() {
  const { hasPermission, hasRole, user } = useAuthStore();
  const router = useRouter();

  const isKaprog = hasRole(ROLE_IDS.KAPROG);

  const userMajorId = user?.profile?.major_id;

  const createSchoolTemplateMutation = useCreateSchoolTemplateMutation();


  const canCreate = hasPermission("school-assessment-templates:create");

  const { data: majorsQueryResult, isLoading: isMajorsLoading } = useMajorsQuery({ per_page: 50 }, canCreate);
  const majorsList: Major[] = majorsQueryResult?.data || [];

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<SchoolAssessmentTemplateInput>({
    resolver: zodResolver(schoolAssessmentTemplateSchema),
    defaultValues: {
      name: "",
      major_id: isKaprog && userMajorId ? userMajorId : 0,
      items: [
        { component_name: "Presentasi & Pemaparan Laporan", weight: 30 },
        { component_name: "Penguasaan Materi & Tanya Jawab", weight: 40 },
        { component_name: "Sikap & Kelengkapan Berkas", weight: 30 },
      ],
    },
  });

  const watchedMajorId = useWatch({ control, name: "major_id" });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const watchedItems = useWatch({ control, name: "items" }) || [];
  const totalWeight = watchedItems.reduce((acc: number, item: { weight: number }) => acc + (Number(item.weight) || 0), 0);

  const onSubmit = async (data: SchoolAssessmentTemplateInput) => {
    if (totalWeight !== 100) {
      return;
    }

    const payload = {
      name: data.name.trim(),
      major_id: data.major_id,
      items: data.items.map((i: { component_name: string; weight: number }) => ({
        component_name: i.component_name.trim(),
        weight: Number(i.weight),
      })),
    };

    try {
      await createSchoolTemplateMutation.mutateAsync(payload);
      router.push("/dashboard/school/assessment-templates");
    } catch (err: unknown) {
      console.error("Gagal membuat template penilaian:", err);
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/school/assessment-templates">
      <div className="space-y-6 w-full pb-12 animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Template Penilaian Sekolah"
          subtitle="Buat master format aspek penilaian sekolah sekolah untuk jurusan tertentu."
          backUrl="/dashboard/school/assessment-templates"
          icon={BookOpen}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider border-b border-slate-200 pb-3">
              Informasi Umum Template
            </h3>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-navy-internity">
                  Nama Template Penilaian <span className="text-red-600">*</span>
                </label>
                <Input
                  placeholder="Misal: Rubrik Ujian Sidang PKL RPL 2026"
                  {...register("name")}
                  error={errors.name?.message}
                />
              </div>

              {!isKaprog && (
                <div className="space-y-1.5">
                  <label className="block text-sm font-semibold text-navy-internity">
                    Khusus Untuk Jurusan <span className="text-red-600">*</span>
                  </label>
                  <Select
                    value={watchedMajorId ? String(watchedMajorId) : ""}
                    onChange={(e) => setValue("major_id", Number(e.target.value) || 0, { shouldValidate: true })}
                    disabled={isMajorsLoading}
                    options={[
                      { value: "", label: "-- Pilih Jurusan Sekolah --" },
                      ...majorsList.map((m) => ({
                        value: String(m.id),
                        label: m.code ? `${m.name} (${m.code})` : m.name,
                      })),
                    ]}
                  />
                  {errors.major_id && (
                    <p className="text-xs text-red-600 mt-1 font-medium">{errors.major_id.message}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
                  Kriteria & Aspek Penilaian
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tentukan komponen penilaian beserta bobot persentasenya. Total bobot WAJIB 100%.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className={`text-xs font-bold px-3 py-1.5 rounded-full border ${
                    totalWeight === 100
                      ? "bg-teal-internity/10 text-teal-internity border-teal-internity/20"
                      : "bg-red-600/10 text-red-600 border-red-600/20 animate-pulse"
                  }`}
                >
                  Total Bobot: {totalWeight}% / 100%
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ component_name: "", weight: 0 })}
                  className="flex items-center gap-1.5 shrink-0"
                >
                  <Plus size={14} />
                  Tambah Aspek
                </Button>
              </div>
            </div>

            <div className="space-y-4">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-start sm:items-center gap-4 relative group"
                >
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      Komponen / Aspek #{index + 1}
                    </label>
                    <Input
                      placeholder="Misal: Presentasi & Pemaparan Laporan"
                      {...register(`items.${index}.component_name`)}
                      error={errors.items?.[index]?.component_name?.message}
                    />
                  </div>

                  <div className="w-full sm:w-36">
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      Bobot (%)
                    </label>
                    <Input
                      type="number"
                      placeholder="30"
                      {...register(`items.${index}.weight`, { valueAsNumber: true })}
                      error={errors.items?.[index]?.weight?.message}
                    />
                  </div>

                  <div className="sm:pt-5 self-end sm:self-auto">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={fields.length <= 1}
                      onClick={() => remove(index)}
                      className="text-red-600 disabled:opacity-50 hover:text-red-600 hover:bg-red-600/10 p-2"
                      title="Hapus Aspek Ini"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              ))}
              {errors.items?.root && (
                <p className="text-xs text-red-600 font-medium">{errors.items.root.message}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/school/assessment-templates")}
              disabled={createSchoolTemplateMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="teal-internity"
              isLoading={createSchoolTemplateMutation.isPending}
              disabled={totalWeight !== 100}
            >
              Simpan Template Penilaian
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
