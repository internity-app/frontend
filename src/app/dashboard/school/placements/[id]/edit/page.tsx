"use client";

import React, { useEffect, useState, use, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { placementSchema, PlacementInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Student, InternshipPeriod, Company, SchoolAssessmentTemplate, UpdatePlacementPayload } from "@/types";
import { MapPin, Save, Info, RefreshCw } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { ROLE_IDS } from "@/constants";
import { usePlacementDetailQuery, useRecommendedCompaniesQuery } from "@/hooks/queries/usePlacementQueries";
import { useUpdatePlacementMutation } from "@/hooks/mutations/usePlacementMutations";
import { useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { useStudentsQuery } from "@/hooks/queries/useMonitoringQueries";
import { useSupervisorsQuery } from "@/hooks/queries/useMajorClassQueries";
import { useSchoolTemplatesQuery } from "@/hooks/queries/useSchoolAssessmentTemplateQueries";

export default function EditPlacementPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id ? Number(resolvedParams.id) : 0;

  const { hasPermission, isLoading: authLoading } = useAuthStore();
  const router = useRouter();

  const canUpdate = hasPermission("placements:update");

  const { data: placementDetail, isLoading: isDetailLoading } = usePlacementDetailQuery(id, !authLoading && Boolean(id));
  const updatePlacementMutation = useUpdatePlacementMutation();

  const [studentLabelState, setStudentLabel] = useState("");
  const studentLabel = studentLabelState || placementDetail?.student?.full_name || "";

  const [userSelectedMajorId, setUserSelectedMajorId] = useState<number>();
  const selectedMajorId = userSelectedMajorId ?? (
    placementDetail?.student?.major_id ||
    placementDetail?.student?.class?.major_id ||
    placementDetail?.student?.class?.major?.id
  );

  const [companyLabelState, setCompanyLabel] = useState("");
  const companyLabel = companyLabelState || placementDetail?.company?.name || "";

  const [schoolSupervisorLabelState, setSchoolSupervisorLabel] = useState("");
  const supervisorObj = placementDetail?.school_supervisor as { full_name?: string; user?: { full_name?: string } } | null;
  const schoolSupervisorLabel = schoolSupervisorLabelState || supervisorObj?.full_name || supervisorObj?.user?.full_name || "";

  const [assessmentTemplateLabelState, setAssessmentTemplateLabel] = useState("");
  const assessmentTemplateLabel = assessmentTemplateLabelState || placementDetail?.school_assessment_template?.name || "";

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
      status: "",
      notes: "",
    },
  });

  const watchedValues = useWatch({ control });
  const placementType = watchedValues.placement_type;
  const studentId = watchedValues.student_id;
  const companyId = watchedValues.company_id;
  const schoolSupervisorId = watchedValues.school_supervisor_id;
  const assessmentTemplateId = watchedValues.school_assessment_template_id;

  const { data: studentsQueryResult } = useStudentsQuery({ per_page: 50 });
  const studentsList = useMemo(() => studentsQueryResult?.data || [], [studentsQueryResult?.data]);

  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery({ per_page: 50 });
  const allPeriods: InternshipPeriod[] = useMemo(() => periodsData?.data || [], [periodsData]);

  const { data: recommendedCompaniesRes } = useRecommendedCompaniesQuery(
    { per_page: 50, major_id: selectedMajorId || undefined },
    placementType === "Industry" && !!selectedMajorId
  );
  const recommendedCompanies = useMemo(() => recommendedCompaniesRes?.data || [], [recommendedCompaniesRes]);

  const { data: rawSupervisors = [] } = useSupervisorsQuery({ role_id: ROLE_IDS.PEMBIMBING_SEKOLAH });

  const { data: templatesRes } = useSchoolTemplatesQuery(
    { per_page: 50, major_id: selectedMajorId },
    !!selectedMajorId
  );
  const templatesList = useMemo(() => templatesRes?.data || [], [templatesRes]);

  const isLoadingMetadata = isLoadingPeriods;

  const fetchStudentOptions = useCallback(
    async ({ search: query }: { search: string; per_page?: number }): Promise<AsyncSelectOption<{ major_id?: number }>[]> => {
      const q = query.toLowerCase().trim();
      const filtered = studentsList.filter((s: Student) => {
        const name = (s.full_name || "").toLowerCase();
        const nis = (s.nis || s.student_number || "").toLowerCase();
        return !q || name.includes(q) || nis.includes(q);
      });
      return filtered.slice(0, 20).map((s: Student) => ({
        value: String(s.id),
        label: s.full_name || "Siswa",
        sublabel: `NIS: ${s.nis || s.student_number || "-"}`,
        raw: { major_id: s.major_id || s.class?.major_id || s.class?.major?.id },
      }));
    },
    [studentsList]
  );

  const fetchSupervisorOptions = useCallback(
    async ({ search: query }: { search: string; per_page?: number }) => {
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

  const fetchTemplateOptions = useCallback(
    async ({ search: query }: { search: string; per_page?: number }) => {
      if (!selectedMajorId) return [];
      const q = query.toLowerCase().trim();
      const filtered = templatesList.filter((t: SchoolAssessmentTemplate) =>
        t.name.toLowerCase().includes(q)
      );
      return filtered.slice(0, 20).map((t: SchoolAssessmentTemplate) => ({
        value: String(t.id),
        label: t.name,
      }));
    },
    [selectedMajorId, templatesList]
  );

  const fetchCompanyOptions = useCallback(
    async ({ search: query }: { search: string }) => {
      if (!selectedMajorId) return [];
      const q = query.toLowerCase().trim();
      const filtered = recommendedCompanies.filter((c: Company) =>
        c.name.toLowerCase().includes(q)
      );
      return filtered.slice(0, 20).map((c: Company) => ({
        value: String(c.id),
        label: c.name,
        sublabel: c.available_quota !== undefined
          ? `Sisa Kuota: ${c.available_quota}`
          : `Kuota: ${c.student_quota || 0}`,
      }));
    },
    [selectedMajorId, recommendedCompanies]
  );

  useEffect(() => {
    if (placementDetail) {
      const studentVal = placementDetail.student?.id || placementDetail.student_id;
      const periodVal = placementDetail.internship_period?.id || placementDetail.internship_period_id;
      const companyVal = placementDetail.company?.id || placementDetail.company_id;
      const supervisorVal = placementDetail.school_supervisor?.id || placementDetail.school_supervisor_id;
      const templateVal = placementDetail.school_assessment_template?.id || placementDetail.school_assessment_template_id;

      setValue("student_id", studentVal ? Number(studentVal) : 0);
      setValue("internship_period_id", periodVal ? Number(periodVal) : 0);
      setValue("placement_type", (placementDetail.placement_type as "Industry" | "Entrepreneurship" | "School") || "Industry");
      setValue("company_id", companyVal ? Number(companyVal) : 0);
      setValue("school_supervisor_id", supervisorVal ? Number(supervisorVal) : 0);
      setValue("school_assessment_template_id", templateVal ? Number(templateVal) : 0);
      setValue("start_date", placementDetail.start_date || "");
      setValue("end_date", placementDetail.end_date || "");
      setValue("status", placementDetail.status || "");
      setValue("notes", placementDetail.notes || "");
    }
  }, [placementDetail, setValue]);

  const onSubmit = async (data: PlacementInput) => {
    if (data.placement_type === "Industry" && !data.company_id) {
      setError("company_id", {
        type: "manual",
        message: "Perusahaan Mitra wajib dipilih untuk tipe penempatan Industri.",
      });
      return;
    }

    try {
      const payload: UpdatePlacementPayload = {
        student_id: data.student_id,
        internship_period_id: data.internship_period_id,
        placement_type: data.placement_type,
        company_id: data.placement_type === "Industry" && data.company_id ? data.company_id : null,
        school_supervisor_id: data.school_supervisor_id,
        school_assessment_template_id: data.school_assessment_template_id,
        start_date: data.start_date,
        end_date: data.end_date,
        status: data.status,
        notes: data.notes?.trim() || null,
      };

      await updatePlacementMutation.mutateAsync({ id, payload });
      router.push("/dashboard/school/placements");
    } finally {}
  };

  if (authLoading || isLoadingMetadata || isDetailLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={24} className="text-text-muted animate-spin" />
      </div>
    );
  }

  if (!placementDetail) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <p className="text-text-muted">Gagal memuat data penempatan atau ID tidak ditemukan.</p>
        <Button variant="outline" onClick={() => window.location.reload()} className="flex items-center gap-2">
          <RefreshCw size={14} />
          Coba Lagi
        </Button>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate}>
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Penempatan PKL Siswa"
          subtitle="Perbarui data penempatan magang, guru pembimbing, atau status pelaksanaan PKL siswa."
          backUrl="/dashboard/school/placements"
          icon={MapPin}
        />

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
          >
            <div className="rounded-lg bg-bg border border-border p-4 flex gap-3 items-start">
              <Info size={20} className="text-navy shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="text-sm font-bold text-navy">Ketentuan Penempatan Sekolah</span>
                <p className="text-sm text-text-muted leading-relaxed">
                  Sekolah hanya menentukan Perusahaan Mitra induk. Cabang spesifik, pembimbing lapangan, dan jadwal kerja siswa akan dikonfigurasikan kemudian langsung oleh Pembimbing Perusahaan terkait.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <AsyncSelect<{ major_id?: number }>
                  label="Siswa PKL *"
                  placeholder="Ketik nama atau NIS siswa..."
                  value={studentId || ""}
                  initialLabel={studentLabel}
                  onChange={(val, opt) => {
                    setValue("student_id", Number(val));
                    setStudentLabel(opt?.label || "");
                    if (opt?.raw?.major_id) {
                      setUserSelectedMajorId(opt.raw.major_id);
                    } else {
                      setUserSelectedMajorId(undefined);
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
                    { value: "", label: "Pilih Periode" },
                    ...allPeriods
                      .filter(p => p.is_active || String(p.id) === String(placementDetail?.internship_period?.id))
                      .map((p: InternshipPeriod) => ({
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
                  {...register("placement_type")}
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
                <label className="block text-xs font-medium uppercase tracking-[0.03em] text-text-muted mb-1.5">
                  Status Penempatan
                </label>
                <div className="h-10 rounded border border-border bg-bg px-3.5 py-2 text-sm text-navy font-semibold flex items-center cursor-not-allowed select-none">
                  {(() => {
                    const statusVal = watchedValues.status;
                    switch (statusVal) {
                      case "Draft": return "Draf";
                      case "Pending": return "Menunggu Persetujuan Perusahaan";
                      case "Active": return "Aktif PKL";
                      case "Completed": return "Selesai PKL";
                      case "Cancelled": return "Dibatalkan";
                      case "Dropped": return "Putus PKL";
                      default: return statusVal || "-";
                    }
                  })()}
                </div>
                {/* Hidden input to keep form value intact when submitting */}
                <Input type="hidden" {...register("status")} />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-sm font-bold text-navy">Catatan / Deskripsi Tambahan</label>
                <textarea
                  id="notes"
                  {...register("notes")}
                  placeholder="Tuliskan keterangan penempatan jika ada..."
                  rows={3}
                  className="w-full rounded-md border border-border px-3.5 py-2 text-base text-navy placeholder-text-muted outline-none focus:border-primary transition"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/school/placements")}
                disabled={updatePlacementMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="solid"
                  isLoading={updatePlacementMutation.isPending}
                  className="flex items-center gap-1.5 shadow-sm cursor-pointer"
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
