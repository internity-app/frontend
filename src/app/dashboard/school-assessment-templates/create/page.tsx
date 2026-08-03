"use client";

import React, { useRef, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { schoolAssessmentTemplateSchema, SchoolAssessmentTemplateInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";

import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { toast } from "@/lib/toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { academicService, assessmentService } from "@/services";
import { Major } from "@/types";

import { Save, Plus, Trash2, BookOpen, Layers } from "lucide-react";

export default function CreateSchoolAssessmentTemplatePage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const canCreate = hasPermission("school-assessment-templates:create");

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
      items: [
        { component_name: "Kualitas Laporan & Dokumentasi", weight: 30 },
        { component_name: "Presentasi & Penguasaan Materi", weight: 40 },
        { component_name: "Tanya Jawab & Respon Ujian", weight: 30 },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const watchItems = watch("items") || [];
  const selectedMajorId = watch("major_id");
  const totalWeight = watchItems.reduce((acc, curr) => acc + (Number(curr.weight) || 0), 0);

  useEffect(() => {
    setHeaderTitle("Template Penilaian Sidang > Tambah Template");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [majorsList, setMajorsList] = useState<Major[]>([]);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchMajors = async () => {
      try {
        const res = await academicService.getMajors({ per_page: 20 });
        if (isMounted) {
          const list = res.data?.data || [];
          setMajorsList(list);

          if (hasRole("Kaprog/Kaprodi")) {
            const userMajorName = (user?.profile as { major_name?: string })?.major_name;
            const kaprogMajor = list.find(
              (m: Major) => m.name.toLowerCase() === userMajorName?.toLowerCase()
            );
            if (kaprogMajor) {
              setValue("major_id", kaprogMajor.id.toString());
            }
          }
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchMajors();
    return () => {
      isMounted = false;
    };
  }, [authLoading, user, hasRole, setValue]);

  const isSavingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  const onSubmit = async (data: SchoolAssessmentTemplateInput) => {
    if (isSavingRef.current) return;

    if (totalWeight !== 100) {
      toast.info(`Total bobot persentase harus tepat 100%. Total saat ini: ${totalWeight}%.`);
      return;
    }

    isSavingRef.current = true;
    setIsSaving(true);

    const payload = {
      name: data.name.trim(),
      major_id: Number(data.major_id),
      items: data.items.map((i) => ({
        component_name: i.component_name.trim(),
        weight: Number(i.weight),
      })),
    };

    try {
      await assessmentService.createSchoolTemplate(payload);
      sessionStorage.setItem("alert_message_success", `Template penilaian '${data.name}' berhasil dibuat.`);
      router.push("/dashboard/school-assessment-templates");
    } catch (err: unknown) {
      isSavingRef.current = false;
      setIsSaving(false);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || "Terjadi kesalahan saat membuat template.");
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/school-assessment-templates">
      <div className="space-y-6 w-full pb-12">
        <SubpageHeader
          title="Tambah Template Penilaian Sidang"
          subtitle="Buat master format aspek penilaian sidang sekolah untuk jurusan tertentu atau umum."
          backUrl="/dashboard/school-assessment-templates"
          icon={BookOpen}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="bg-white p-6 rounded-lg border border-zinc-200 shadow-xs space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label="Nama Template *"
              {...register("name")}
              error={errors.name?.message}
              placeholder="Contoh: Format Nilai Sidang SIJA"
              className="bg-white"
            />

            <div>
              <Select
                label="Program Keahlian (Jurusan) *"
                {...register("major_id")}
                error={errors.major_id?.message}
                disabled={hasRole("Kaprog/Kaprodi")}
                options={
                  hasRole("Kaprog/Kaprodi") && selectedMajorId
                    ? majorsList
                        .filter((m: Major) => m.id.toString() === selectedMajorId)
                        .map((m: Major) => ({ value: m.id.toString(), label: `${m.name} (${m.code})` }))
                    : [
                        { value: "", label: "-- Umum / Semua Jurusan --" },
                        ...majorsList.map((m: Major) => ({ value: m.id.toString(), label: `${m.name} (${m.code})` })),
                      ]
                }
              />
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-100 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <span className="text-xs font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                <Layers size={16} className="text-blue-600" />
                Kriteria Aspek Penilaian & Bobot (%)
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
                      placeholder="Nama Aspek (contoh: Kualitas Laporan & Dokumen)"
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
              onClick={() => router.push("/dashboard/school-assessment-templates")}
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
              {isSaving ? "Menyimpan..." : "Simpan Template Sidang"}
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
