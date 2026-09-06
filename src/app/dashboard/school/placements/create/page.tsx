"use client";

import React, { useState, useCallback, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { placementSchema, PlacementInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { ROLE_IDS } from "@/constants";
import { Student, InternshipPeriod, Company, SchoolAssessmentTemplate, StorePlacementPayload } from "@/types";
import { MapPin, Save, Info, RefreshCw } from "lucide-react";
import { useCreatePlacementMutation } from "@/hooks/mutations/usePlacementMutations";
import { useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { useStudentsQuery } from "@/hooks/queries/useMonitoringQueries";
import { useSupervisorsQuery } from "@/hooks/queries/useMajorClassQueries";
import { useSchoolTemplatesQuery } from "@/hooks/queries/useSchoolAssessmentTemplateQueries";
import { useRecommendedCompaniesQuery } from "@/hooks/queries/usePlacementQueries";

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

  const fetchSupervisorOptions = useCallback(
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

  const fetchTemplateOptions = useCallback(
    async ({ search: query }: { search: string }) => {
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

  const onSubmit = async (data: PlacementInput) => {
    if (data.placement_type === "Industry" && !data.company_id) {
      setError("company_id", {
        type: "manual",
        message: "Perusahaan Mitra wajib dipilih untuk tipe penempatan Industri.",
      });
      return;
    }

    try {
      const payload: StorePlacementPayload = {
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
        <RefreshCw size={24} className="text-text-muted animate-spin" />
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
                  Sekolah hanya menentukan Perusahaan Mitra induk. Cabang spesifik, pembimbing industri, dan jadwal kerja siswa akan dikonfigurasikan kemudian langsung oleh Admin Perusahaan terkait.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <AsyncSelect<{ major_id?: number }>
                  label="Siswa *"
                  placeholder="Ketik untuk mencari siswa..."
                  value={studentId || ""}
                  initialLabel={studentLabel}
                  onChange={(val, opt) => {
                    setValue("student_id", Number(val));
                    setStudentLabel(opt?.label || "");
                    if (opt?.raw?.major_id) {
                      setSelectedMajorId(opt.raw.major_id);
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
                <label className="text-sm font-bold text-navy">Catatan / Deskripsi Tambahan</label>
                <textarea
                  id="notes"
                  {...register("notes")}
                  placeholder="Tuliskan keterangan plotting jika diperlukan..."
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
                disabled={createPlacementMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="solid"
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
