"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyAssessmentTemplateSchema, CompanyAssessmentTemplateInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";

import Input from "@/components/ui/Input";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { toast } from "@/lib/toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { assessmentService, companyService } from "@/services";
import { Company, AssessmentTemplate } from "@/types";

import { Save, Plus, Trash2, Building2, Layers } from "lucide-react";

export default function CreateCompanyAssessmentTemplatePage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const canCreate = hasPermission("company-assessment-templates:create");

  const [selectedCompanyLabel, setSelectedCompanyLabel] = useState("");

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CompanyAssessmentTemplateInput>({
    resolver: zodResolver(companyAssessmentTemplateSchema),
    defaultValues: {
      name: "",
      company_id: "",
      items: [
        { component_name: "Kedisiplinan & Kehadiran", weight: 30 },
        { component_name: "Hasil Kerja & Kualitas Tugas", weight: 40 },
        { component_name: "Kerjasama Tim & Komunikasi", weight: 30 },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const watchItems = watch("items") || [];
  const selectedCompanyId = watch("company_id");
  const totalWeight = watchItems.reduce((acc, curr) => acc + (Number(curr.weight) || 0), 0);

  useEffect(() => {
    setHeaderTitle("Template Penilaian Industri > Tambah Template");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const fetchCompanyOptions = useCallback(async (query: string): Promise<AsyncSelectOption[]> => {
    try {
      const res = await companyService.getSchoolCompanies({ per_page: 10, search: query });
      const compResObj = res.data as Record<string, unknown>;
      const companies = Array.isArray(compResObj?.data) ? compResObj.data : Array.isArray(res.data) ? res.data : [];
      return (companies as Company[]).map((c: Company) => ({
        value: String(c.id),
        label: c.name,
        sublabel: c.email || undefined,
      }));
    } catch (err) {
      console.error("Gagal memuat opsi perusahaan mitra:", err);
      return [];
    }
  }, []);

  const isSavingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  const onSubmit = async (data: CompanyAssessmentTemplateInput) => {
    if (isSavingRef.current) return;

    if (totalWeight !== 100) {
      toast.info(`Total bobot persentase harus tepat 100%. Total saat ini: ${totalWeight}%.`);
      return;
    }

    isSavingRef.current = true;
    setIsSaving(true);

    const payload = {
      name: data.name.trim(),
      company_id: Number(data.company_id),
      items: data.items.map((i) => ({
        component_name: i.component_name.trim(),
        weight: Number(i.weight),
      })),
    };

    try {
      await assessmentService.createCompanyTemplate(payload as unknown as Partial<AssessmentTemplate>);
      sessionStorage.setItem("alert_message_success", `Template penilaian industri '${data.name}' berhasil dibuat.`);
      router.push("/dashboard/company/assessment-templates");
    } catch (err: unknown) {
      isSavingRef.current = false;
      setIsSaving(false);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || "Terjadi kesalahan saat membuat template.");
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/assessment-templates">
      <div className="space-y-6 w-full pb-12">
        <SubpageHeader
          title="Tambah Template Penilaian Industri Baru"
          subtitle="Buat master format kriteria penilaian industri untuk mitra perusahaan tertentu."
          backUrl="/dashboard/company/assessment-templates"
          icon={Building2}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="bg-white p-6 rounded-lg border border-zinc-200 shadow-xs space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label="Nama Template *"
              {...register("name")}
              error={errors.name?.message}
              placeholder="Contoh: Format Nilai Performa Industri PT Telekomunikasi"
              className="bg-white"
            />

            <div>
              <label className="block text-xs font-bold text-zinc-900 uppercase tracking-wider mb-1">
                Perusahaan Mitra *
              </label>
              <AsyncSelect
                placeholder="Ketik nama perusahaan mitra..."
                value={selectedCompanyId}
                initialLabel={selectedCompanyLabel}
                onChange={(val, opt) => {
                  setValue("company_id", val);
                  setSelectedCompanyLabel(opt?.label || "");
                }}
                fetchOptions={fetchCompanyOptions}
              />
              {errors.company_id && (
                <p className="text-xs text-danger font-medium mt-1">{errors.company_id.message}</p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-100 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <span className="text-xs font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                <Layers size={16} className="text-blue-600" />
                Kriteria Aspek Penilaian Industri & Bobot (%)
              </span>
              {totalWeight === 100 ? (
                <Badge variant="success">Total Bobot: 100% ✓ OK</Badge>
              ) : (
                <Badge variant="danger">Total Bobot: {totalWeight}% (Wajib 100%)</Badge>
              )}
            </div>

            <div className="space-y-3">
              {fields.map((field, idx) => (
                <div key={field.id} className="flex items-center gap-3 bg-zinc-50/80 p-3 rounded-lg border border-zinc-200">
                  <span className="text-xs font-bold text-zinc-400 w-6 text-center">{idx + 1}.</span>
                  <div className="flex-1">
                    <Input
                      {...register(`items.${idx}.component_name`)}
                      error={errors.items?.[idx]?.component_name?.message}
                      placeholder="Nama Aspek (contoh: Kedisiplinan & Kehadiran)"
                      className="bg-white text-xs font-medium"
                    />
                  </div>
                  <div className="w-28 flex items-center gap-1.5">
                    <Input
                      type="number"
                      min="1"
                      max="100"
                      {...register(`items.${idx}.weight`)}
                      error={errors.items?.[idx]?.weight?.message}
                      placeholder="30"
                      className="bg-white text-xs font-bold text-center"
                    />
                    <span className="text-xs font-bold text-zinc-500">%</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      if (fields.length <= 1) {
                        toast.info("Minimal harus ada 1 item kriteria penilaian.");
                        return;
                      }
                      remove(idx);
                    }}
                    title="Hapus Kriteria"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => append({ component_name: "", weight: 10 })}
              className="w-full border-dashed border-zinc-300 text-zinc-600 hover:border-zinc-400 flex items-center justify-center gap-1.5 cursor-pointer py-2.5"
            >
              <Plus size={14} />
              Tambah Item Kriteria Aspek
            </Button>
          </div>

          <div className="flex items-center justify-end pt-5 border-t border-zinc-100 gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push("/dashboard/company/assessment-templates")}
              disabled={isSaving}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              size="sm"
              disabled={isSaving}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={14} />
              {isSaving ? "Menyimpan..." : "Simpan Template Industri"}
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
