"use client";

import React, { useState, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { placementSchema, PlacementInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { ROLE_IDS } from "@/constants";
import { Student, InternshipPeriod, } from "@/types";
import { MapPin, Save, Info, RefreshCw } from "lucide-react";
import { useCreatePlacementMutation } from '@/hooks/mutations/school/placementsMutations';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import { useStudentOptionsFetcher } from '@/hooks/queries/global/selectOptionsQueries';
import { useRecommendedCompanyOptionsFetcher } from '@/hooks/queries/school/placementsQueries';
import { useSupervisorOptionsFetcher } from '@/hooks/queries/school/schoolSupervisorsQueries';
import { useSchoolTemplateOptionsFetcher } from '@/hooks/queries/school/assessmentTemplatesQueries';

export default function CreatePlacementPage() {
  const { hasPermission, isLoading: authLoading } = useAuthStore();
  const router = useRouter();

  const [studentLabel, setStudentLabel] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState<number>();
  const [companyLabel, setCompanyLabel] = useState("");
  const [schoolSupervisorLabel, setSchoolSupervisorLabel] = useState("");
  const [assessmentTemplateLabel, setAssessmentTemplateLabel] = useState("");

  const canCreate = hasPermission("placements:create");
  const createPlacementMutation = useCreatePlacementMutation();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    setError,
    formState: { errors },
  } = useForm<PlacementInput>({
    resolver: zodResolver(placementSchema),
    defaultValues: {
      student_id: 0,
      internship_period_id: 0,
      placement_type: "Industry",
      company_id: 0,
      school_supervisor_id: 0,
      school_assessment_template_id: 0,
      start_date: "",
      end_date: "",
      status: "Pending",
      notes: "",
    },
  });

  const watchedValues = useWatch({ control });
  const placementType = watchedValues.placement_type;
  const studentId = watchedValues.student_id;
  const companyId = watchedValues.company_id;
  const schoolSupervisorId = watchedValues.school_supervisor_id;
  const assessmentTemplateId = watchedValues.school_assessment_template_id;

  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery({ per_page: 50 });
  const allPeriods: InternshipPeriod[] = useMemo(() => periodsData?.data || [], [periodsData]);

  const isLoadingMetadata = isLoadingPeriods;

  const fetchStudentOptions = useStudentOptionsFetcher();
  const fetchCompanyOptions = useRecommendedCompanyOptionsFetcher(selectedMajorId);
  const fetchSupervisorOptions = useSupervisorOptionsFetcher({ role_id: ROLE_IDS.PEMBIMBING_SEKOLAH });
  const templateParams = useMemo(() => (selectedMajorId ? { major_id: selectedMajorId } : undefined), [selectedMajorId]);
  const fetchTemplateOptions = useSchoolTemplateOptionsFetcher(templateParams);

  const onSubmit = async (data: PlacementInput) => {
    if (data.placement_type === "Industry" && !data.company_id) {
      setError("company_id", {
        type: "manual",
        message: "Perusahaan Mitra wajib dipilih untuk tipe penempatan Industri.",
      });
      return;
    }

    try {
      const payload: PlacementInput = {
        student_id: data.student_id,
        internship_period_id: data.internship_period_id,
        placement_type: data.placement_type,
        company_id: data.placement_type === "Industry" && data.company_id ? data.company_id : null,
        school_supervisor_id: data.school_supervisor_id,
        school_assessment_template_id: data.school_assessment_template_id,
        start_date: data.start_date,
        end_date: data.end_date,
        status: data.placement_type === "Industry" ? (data.status || "Pending") : "Active",
        notes: data.notes?.trim() || null,
      };

      await createPlacementMutation.mutateAsync(payload);
      router.push("/dashboard/school/placements");
    } finally {}
  };

  if (authLoading || isLoadingMetadata) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={24} className="text-slate-500 animate-spin" />
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canCreate}>
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Plot Penempatan PKL Siswa"
          subtitle="Petakan siswa ke perusahaan mitra induk beserta guru pembimbing dan rancangan penilaian."
          backUrl="/dashboard/school/placements"
          icon={MapPin}
        />

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
          >
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 flex gap-3 items-start">
              <Info size={20} className="text-navy-internity shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="text-sm font-bold text-navy-internity">Ketentuan Penempatan Sekolah</span>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Sekolah hanya menentukan Perusahaan Mitra induk. Cabang spesifik, pembimbing industri, dan jadwal kerja siswa akan dikonfigurasikan kemudian langsung oleh Admin Perusahaan terkait.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <AsyncSelect<Student>
                  label="Siswa *"
                  placeholder="Ketik untuk mencari siswa..."
                  value={studentId || ""}
                  initialLabel={studentLabel}
                  onChange={(val, opt) => {
                    setValue("student_id", Number(val));
                    setStudentLabel(opt?.label || "");
                    const majorId = opt?.raw?.major_id || opt?.raw?.class?.major_id || opt?.raw?.class?.major?.id;
                    if (majorId) {
                      setSelectedMajorId(majorId);
                    } else {
                      setSelectedMajorId(undefined);
                    }
                    setValue("company_id", 0);
                    setCompanyLabel("");
                    setValue("school_assessment_template_id", 0);
                    setAssessmentTemplateLabel("");
                  }}
                  fetchOptions={fetchStudentOptions}
                  error={errors.student_id?.message}
                />
              </div>

              <div>
                <Select
                  label="Periode Pelaksanaan PKL *"
                  id="internship_period_id"
                  {...register("internship_period_id")}
                  error={errors.internship_period_id?.message}
                  options={[
                    { value: 0, label: "Pilih Periode" },
                    ...allPeriods.filter(p => p.is_active).map((p: InternshipPeriod) => ({
                      value: String(p.id),
                      label: p.name,
                    })),
                  ]}
                />
              </div>

              <div>
                <Select
                  label="Tipe Penempatan *"
                  id="placement_type"
                  {...register("placement_type", {
                    onChange: (e) => {
                      const val = e.target.value;
                      if (val === "School" || val === "Entrepreneurship") {
                        setValue("status", "Active");
                        setValue("company_id", 0);
                        setCompanyLabel("");
                      } else if (val === "Industry") {
                        setValue("status", "Pending");
                      }
                    },
                  })}
                  error={errors.placement_type?.message}
                  options={[
                    { value: "Industry", label: "Kemitraan Industri" },
                    { value: "Entrepreneurship", label: "Wirausaha / Mandiri" },
                    { value: "School", label: "Sekolah" },
                  ]}
                />
              </div>

              {placementType === "Industry" ? (
                <div>
                  <AsyncSelect
                    label="Perusahaan Mitra *"
                    placeholder={selectedMajorId ? "Ketik nama perusahaan mitra..." : "Pilih siswa terlebih dahulu"}
                    value={companyId || ""}
                    initialLabel={companyLabel}
                    disabled={!selectedMajorId}
                    onChange={(val, opt) => {
                      setValue("company_id", Number(val));
                      setCompanyLabel(opt?.label || "");
                    }}
                    fetchOptions={fetchCompanyOptions}
                    error={errors.company_id?.message}
                  />
                </div>
              ) : (
                <div className="hidden"></div>
              )}

              <div>
                <AsyncSelect
                  label="Guru Pembimbing Sekolah *"
                  placeholder="Ketik nama Guru Pembimbing..."
                  value={schoolSupervisorId || ""}
                  initialLabel={schoolSupervisorLabel}
                  onChange={(val, opt) => {
                    setValue("school_supervisor_id", Number(val));
                    setSchoolSupervisorLabel(opt?.label || "");
                  }}
                  fetchOptions={fetchSupervisorOptions}
                  error={errors.school_supervisor_id?.message}
                />
              </div>

              <div className="space-y-1.5">
                <AsyncSelect
                  label="Template Penilaian Sekolah *"
                  placeholder={selectedMajorId ? "Ketik nama template penilaian..." : "Pilih siswa terlebih dahulu"}
                  value={assessmentTemplateId || ""}
                  initialLabel={assessmentTemplateLabel}
                  disabled={!selectedMajorId}
                  onChange={(val, opt) => {
                    setValue("school_assessment_template_id", Number(val));
                    setAssessmentTemplateLabel(opt?.label || "");
                  }}
                  fetchOptions={fetchTemplateOptions}
                  error={errors.school_assessment_template_id?.message}
                />
              </div>

              <div>
                <Input
                  label="Tanggal Mulai PKL *"
                  type="date"
                  id="start_date"
                  {...register("start_date")}
                  error={errors.start_date?.message}
                />
              </div>

              <div>
                <Input
                  label="Tanggal Selesai PKL *"
                  type="date"
                  id="end_date"
                  {...register("end_date")}
                  error={errors.end_date?.message}
                />
              </div>

              <div>
                <Select
                  label="Status Awal Penempatan *"
                  id="status"
                  {...register("status")}
                  disabled={placementType !== "Industry"}
                  error={errors.status?.message}
                  options={
                    placementType === "Industry"
                      ? [
                          { value: "Pending", label: "Menunggu Persetujuan Perusahaan" },
                          { value: "Draft", label: "Draf" },
                        ]
                      : [
                          { value: "Active", label: "Aktif PKL" },
                        ]
                  }
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-sm font-bold text-navy-internity">Catatan / Deskripsi Tambahan</label>
                <textarea
                  id="notes"
                  {...register("notes")}
                  placeholder="Tuliskan keterangan plotting jika diperlukan..."
                  rows={3}
                  className="w-full rounded-md border border-slate-200 px-3.5 py-2 text-base text-navy-internity placeholder:text-slate-500 outline-none focus:border-teal-internity transition"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard/school/placements")}
                disabled={createPlacementMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="teal-internity"
                  isLoading={createPlacementMutation.isPending}
                  className="flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Penempatan
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}





