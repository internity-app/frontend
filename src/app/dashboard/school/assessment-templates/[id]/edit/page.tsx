"use client";

import React, { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { schoolAssessmentTemplateSchema, SchoolAssessmentTemplateInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";


import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { toast } from "@/lib/toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { Major, SchoolAssessmentTemplate } from "@/types";
import { Plus, Trash2, BookOpen, Loader2 } from "lucide-react";
import { useSchoolTemplateDetailQuery } from "@/hooks/queries/useSchoolAssessmentTemplateQueries";
import { useUpdateSchoolTemplateMutation } from "@/hooks/mutations/useSchoolAssessmentTemplateMutations";
import { useMajorsQuery } from "@/hooks/queries/useMajorClassQueries";

export default function EditSchoolAssessmentTemplatePage() {
  const { hasPermission, isLoading: authLoading, user } = useAuthStore();

  const router = useRouter();
  const params = useParams();
  const templateId = Number(params.id);

  const isKaprog = user?.roles?.some(role => 
    typeof role === 'string' && (role.toLowerCase().includes("kaprog") || role.toLowerCase().includes("keprodi"))
  ) ?? false;

  const canUpdate = hasPermission("school-assessment-templates:update");


  const { data: majorsQueryResult, isLoading: isMajorsLoading } = useMajorsQuery({ per_page: 100 }, canUpdate);
  const majorsList: Major[] = majorsQueryResult?.data || [];

  const { data: templateDetail, isLoading: isTemplateLoading } = useSchoolTemplateDetailQuery(templateId, !authLoading && canUpdate);
  const updateSchoolTemplateMutation = useUpdateSchoolTemplateMutation();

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
      major_id: "",
      items: [{ component_name: "", weight: 100 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const watchItems = useWatch({ control, name: "items" }) || [];
  const watchedMajorId = useWatch({ control, name: "major_id" });
  const totalWeight = watchItems.reduce((acc, curr) => acc + (Number(curr.weight) || 0), 0);

  useEffect(() => {
    if (templateDetail) {
      const template = templateDetail as SchoolAssessmentTemplate;
      setValue("name", template.name || "");
      setValue("major_id", template.major?.id ? String(template.major.id) : "");
      
      const rawComponents = template.items || [];
      if (rawComponents.length > 0) {
        const mapped = rawComponents.map((c) => ({
          component_name: c.component_name || "",
          weight: Number(c.weight) || 0,
        }));
        setValue("items", mapped, { shouldValidate: true });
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
      router.push("/dashboard/school/assessment-templates");
    } catch (err: unknown) {
      console.error("Gagal mengupdate template penilaian:", err);
    }
  };

  if (isTemplateLoading || authLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center justify-center gap-3 text-text-muted">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm">Memuat data template penilaian...</p>
        </div>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/assessment-templates">
      <div className="space-y-6 w-full pb-12 animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Template Penilaian Sekolah"
          subtitle="Ubah master format aspek penilaian sekolah untuk jurusan tertentu."
          backUrl="/dashboard/school/assessment-templates"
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
                  Nama Template Penilaian <span className="text-danger">*</span>
                </label>
                <Input
                  placeholder="Misal: Rubrik Ujian Sidang PKL RPL 2026"
                  {...register("name")}
                  error={errors.name?.message}
                />
              </div>

              {!isKaprog && (
                <div className="space-y-1.5">
                  <label className="block text-sm font-semibold text-navy">
                    Khusus Untuk Jurusan <span className="text-danger">*</span>
                  </label>
                  <Select
                    value={watchedMajorId || ""}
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
                    <p className="text-xs text-danger mt-1 font-medium">{errors.major_id.message}</p>
                  )}
                </div>
              )}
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
                      ? "bg-teal/10 text-teal border-teal/20"
                      : "bg-danger/10 text-danger border-danger/20 animate-pulse"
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
                  className="p-4 rounded-lg border border-border bg-bg flex flex-col sm:flex-row items-start sm:items-center gap-4 relative group"
                >
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-semibold text-text-muted mb-1">
                      Komponen / Aspek #{index + 1}
                    </label>
                    <Input
                      placeholder="Misal: Presentasi & Pemaparan Laporan"
                      {...register(`items.${index}.component_name`)}
                      error={errors.items?.[index]?.component_name?.message}
                    />
                  </div>

                  <div className="w-full sm:w-36">
                    <label className="block text-xs font-semibold text-text-muted mb-1">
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
                      className="text-danger hover:text-danger hover:bg-danger/10 p-2"
                      title="Hapus Aspek Ini"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              ))}
              {errors.items?.root && (
                <p className="text-xs text-danger font-medium">{errors.items.root.message}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/school/assessment-templates")}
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
