"use client";

import React, { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { schoolAssessmentTemplateSchema, SchoolAssessmentTemplateInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";

import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { toast } from "@/lib/toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { Major, AssessmentTemplate } from "@/types";
import { Plus, Trash2, BookOpen, Loader2 } from "lucide-react";
import { useSchoolTemplateDetailQuery } from "@/hooks/queries/useSchoolAssessmentTemplateQueries";
import { useUpdateSchoolTemplateMutation } from "@/hooks/mutations/useSchoolAssessmentTemplateMutations";
import { useMajorsQuery } from "@/hooks/queries/useMajorClassQueries";

export default function EditSchoolAssessmentTemplatePage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const templateId = Number(params.id);

  const canUpdate = hasPermission("school-assessment-templates:update");

  useEffect(() => {
    setHeaderTitle("Template Penilaian Sidang > Edit Template");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const { data: majorsQueryResult, isLoading: isMajorsLoading } = useMajorsQuery({ per_page: 100 }, canUpdate);
  const majorsList: Major[] = majorsQueryResult?.data || [];

  const { data: templateDetail, isLoading: isTemplateLoading } = useSchoolTemplateDetailQuery(templateId, !authLoading && canUpdate);
  const updateSchoolTemplateMutation = useUpdateSchoolTemplateMutation();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SchoolAssessmentTemplateInput>({
    resolver: zodResolver(schoolAssessmentTemplateSchema),
    defaultValues: {
      name: "",
      major_id: "",
      items: [{ component_name: "", weight: 100 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const watchItems = watch("items") || [];
  const totalWeight = watchItems.reduce((acc, curr) => acc + (Number(curr.weight) || 0), 0);

  useEffect(() => {
    if (templateDetail) {
      const template = templateDetail as AssessmentTemplate;
      setValue("name", template.name || "");
      setValue("major_id", template.major_id ? String(template.major_id) : template.major?.id ? String(template.major.id) : "");
      
      const rawComponents = template.items || [];
      if (rawComponents.length > 0) {
        const mapped = rawComponents.map((c) => ({
          component_name: c.component_name || c.aspect || c.name || "",
          weight: Number(c.weight) || 0,
        }));
        setValue("items", mapped);
      }
    }
  }, [templateDetail, setValue]);

  const onSubmit = async (data: SchoolAssessmentTemplateInput) => {
    if (totalWeight !== 100) {
      toast.info(`Total bobot persentase harus tepat 100%. Total saat ini: ${totalWeight}%.`);
      return;
    }

    const payload = {
      name: data.name.trim(),
      major_id: Number(data.major_id),
      items: data.items.map((i) => ({
        component_name: i.component_name.trim(),
        weight: Number(i.weight),
      })),
    };

    try {
      await updateSchoolTemplateMutation.mutateAsync({ id: templateId, payload });
      router.push("/dashboard/school-assessment-templates");
    } catch (err: unknown) {
      console.error("Gagal memperbarui template penilaian:", err);
    }
  };

  if (isTemplateLoading || isMajorsLoading || authLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center text-zinc-500 gap-2">
        <Loader2 size={24} className="animate-spin text-zinc-400" />
        <span className="text-xs font-medium">Memuat data template penilaian sidang...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school-assessment-templates">
      <div className="space-y-6 w-full pb-12 animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Template Penilaian Sidang"
          subtitle="Perbarui master format aspek penilaian sidang sekolah untuk jurusan ini."
          backUrl="/dashboard/school-assessment-templates"
          icon={BookOpen}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-3">
              Informasi Umum Template
            </h3>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-navy">
                  Nama Template Penilaian <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="Misal: Rubrik Ujian Sidang PKL RPL 2026"
                  {...register("name")}
                  error={errors.name?.message}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-navy">
                  Khusus Untuk Jurusan <span className="text-red-500">*</span>
                </label>
                <Select
                  value={watch("major_id")}
                  onChange={(e) => setValue("major_id", e.target.value, { shouldValidate: true })}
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
                  <p className="text-xs text-red-500 mt-1 font-medium">{errors.major_id.message}</p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-navy uppercase tracking-wider">
                  Kriteria & Aspek Penilaian
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  Tentukan komponen penilaian beserta bobot persentasenya. Total bobot WAJIB 100%.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className={`text-xs font-bold px-3 py-1.5 rounded-full border ${
                    totalWeight === 100
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-red-50 text-red-700 border-red-200 animate-pulse"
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
                  className="p-4 rounded-lg border border-zinc-200 bg-zinc-50/50 flex flex-col sm:flex-row items-start sm:items-center gap-4 relative group"
                >
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-semibold text-zinc-600 mb-1">
                      Komponen / Aspek #{index + 1}
                    </label>
                    <Input
                      placeholder="Misal: Presentasi & Pemaparan Laporan"
                      {...register(`items.${index}.component_name`)}
                      error={errors.items?.[index]?.component_name?.message}
                    />
                  </div>

                  <div className="w-full sm:w-36">
                    <label className="block text-xs font-semibold text-zinc-600 mb-1">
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
                      onClick={() => {
                        if (fields.length <= 1) {
                          toast.info("Minimal harus ada 1 item kriteria penilaian.");
                          return;
                        }
                        remove(index);
                      }}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2"
                      title="Hapus Aspek Ini"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              ))}
              {errors.items?.root && (
                <p className="text-xs text-red-500 font-medium">{errors.items.root.message}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/school-assessment-templates")}
              disabled={updateSchoolTemplateMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              isLoading={updateSchoolTemplateMutation.isPending}
              disabled={totalWeight !== 100}
            >
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
