"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyAssessmentTemplateSchema, CompanyAssessmentTemplateInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";
import Input from "@/components/ui/Input";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Button from "@/components/ui/Button";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { CompanyAssessmentTemplate } from "@/types";
import { Save, Plus, Trash2, Layers, Loader2 } from "lucide-react";
import { useCompanyAssessmentTemplateDetailQuery } from "@/hooks/queries/company/assessmentTemplatesQueries";
import { useCompanyOptionsFetcher } from "@/hooks/queries/global/selectOptionsQueries";
import { useUpdateCompanyAssessmentTemplateMutation } from "@/hooks/mutations/company/assessmentTemplatesMutations";

export default function EditCompanyAssessmentTemplatePage() {
  const { hasPermission, hasRoleType, isLoading: authLoading, user } = useAuthStore();

  const router = useRouter();
  const params = useParams();
  const templateId = Number(params.id);

  const userCompanyId = user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;
  const isCompany = hasRoleType("company") || !!userCompanyId;

  const canUpdate = hasPermission("company-assessment-templates:update");

  const [selectedCompanyLabelState, setSelectedCompanyLabel] = useState("");
  const { data: assessmentTemplateDetail, isLoading: isAssessmentTemplateLoading } = useCompanyAssessmentTemplateDetailQuery(templateId);
  const selectedCompanyLabel = selectedCompanyLabelState || (assessmentTemplateDetail?.company && typeof assessmentTemplateDetail.company === "object" && "name" in assessmentTemplateDetail.company ? String(assessmentTemplateDetail.company.name) : "");
  const updateCompanyAssessmentTemplateMutation = useUpdateCompanyAssessmentTemplateMutation();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CompanyAssessmentTemplateInput>({
    resolver: zodResolver(companyAssessmentTemplateSchema),
    defaultValues: {
      name: "",
      company_id: 0,
      items: [{ component_name: "", weight: 100 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const watchItems = useWatch({ control, name: "items" }) || [];
  const selectedCompanyId = useWatch({ control, name: "company_id" });
  const totalWeight = watchItems.reduce((acc: number, curr: { weight: number }) => acc + (Number(curr.weight) || 0), 0);


  useEffect(() => {
    if (assessmentTemplateDetail) {
      const template = assessmentTemplateDetail as CompanyAssessmentTemplate;
      setValue("name", template.name || "");
      const cId = template.company?.id ? template.company.id : 0;
      setValue("company_id", cId);
      const rawComponents = template.items || [];
      if (rawComponents.length > 0) {
        const mapped = rawComponents.map((c) => ({
          component_name: c.component_name || "",
          weight: Number(c.weight) || 0,
        }));
        setValue("items", mapped, { shouldValidate: true });
      }
    }
  }, [assessmentTemplateDetail, setValue]);

  const fetchCompanyOptions = useCompanyOptionsFetcher();

  const onSubmit = async (data: CompanyAssessmentTemplateInput) => {
    if (totalWeight !== 100) {
      return;
    }

    const payload = {
      name: data.name.trim(),
      company_id: data.company_id,
      items: data.items.map((i: { component_name: string; weight: number }) => ({
        component_name: i.component_name.trim(),
        weight: Number(i.weight),
      })),
    };

    try {
      await updateCompanyAssessmentTemplateMutation.mutateAsync({ id: templateId, payload });
      router.push("/dashboard/company/assessment-templates");
    } catch {
      // Error handled by global interceptor
    }
  };

  if (isAssessmentTemplateLoading || authLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="h-8 w-8 animate-spin text-teal-internity" />
          <p className="text-sm">Memuat data template penilaian...</p>
        </div>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/assessment-templates">
      <div className="space-y-6 w-full pb-12 animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Template Penilaian Industri"
          subtitle="Perbarui format kriteria penilaian kinerja harian & evaluasi siswa PKL oleh perusahaan."
          backUrl="/dashboard/company/assessment-templates"
          icon={Layers}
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
                  placeholder="Misal: Evaluasi Kinerja Industri PT Telekomunikasi"
                  {...register("name")}
                  error={errors.name?.message}
                />
              </div>

              {!isCompany && (
                <div className="space-y-1.5">
                  <label className="block text-sm font-semibold text-navy-internity">
                    Perusahaan <span className="text-red-600">*</span>
                  </label>
                  <AsyncSelect
                    placeholder="Cari & pilih perusahaan..."
                    value={selectedCompanyId}
                    initialLabel={selectedCompanyLabel}
                    onChange={(val, opt) => {
                      setValue("company_id", Number(val) || 0, { shouldValidate: true });
                      setSelectedCompanyLabel(opt?.label || "");
                    }}
                    fetchOptions={fetchCompanyOptions}
                  />
                  {errors.company_id && (
                    <p className="text-xs text-red-600 mt-1 font-medium">{errors.company_id.message}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
                  Kriteria & Aspek Penilaian Industri
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tentukan komponen penilaian beserta bobot persentasenya. Total bobot WAJIB 100%.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className={`text-xs font-bold px-3 py-1.5 rounded-full border ${
                    totalWeight === 100
                      ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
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
                      Komponen / Indikator Kinerja #{index + 1}
                    </label>
                    <Input
                      placeholder="Misal: Kedisiplinan & Kehadiran"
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
              onClick={() => router.push("/dashboard/company/assessment-templates")}
              disabled={updateCompanyAssessmentTemplateMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="teal-internity"
              isLoading={updateCompanyAssessmentTemplateMutation.isPending}
              disabled={totalWeight !== 100}
            >
                <Save size={14} />
                Simpan Perubahan
              </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
