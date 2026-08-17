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
import Modal from "@/components/ui/Modal";
import { toast } from "@/lib/toast";
import { Student, InternshipPeriod, Company, Role, SchoolAssessmentTemplate, User, AssignRolePayload, SchoolSupervisor, UpdatePlacementPayload } from "@/types";
import { MapPin, Save, X, Info, RefreshCw, PlusCircle, CheckCircle2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { usePlacementDetailQuery } from "@/hooks/queries/usePlacementQueries";
import { useUpdatePlacementMutation } from "@/hooks/mutations/usePlacementMutations";
import { useInternshipPeriodsQuery, useSupervisorsQuery } from "@/hooks/queries/useAcademicQueries";
import { useUsersQuery } from "@/hooks/queries/useUserQueries";
import { useAssignRoleMutation } from "@/hooks/mutations/useUserMutations";
import { academicService, companyService, assessmentService, userService } from "@/services";
import Badge from "@/components/ui/Badge";
import { useRecommendedCompaniesQuery } from "@/hooks/queries/usePlacementQueries";

export default function EditPlacementPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id ? Number(resolvedParams.id) : 0;

  const { hasPermission, isLoading: authLoading } = useAuthStore();
  const router = useRouter();

  const [studentLabel, setStudentLabel] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState<number>();
  const [companyLabel, setCompanyLabel] = useState("");
  const [schoolSupervisorLabel, setSchoolSupervisorLabel] = useState("");
  const [assessmentTemplateLabel, setAssessmentTemplateLabel] = useState("");

  const canUpdate = hasPermission("placements:update");

  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false);
  const [selectedUserToAssign, setSelectedUserToAssign] = useState("");
  const [isAssigningRole, setIsAssigningRole] = useState(false);
  const [rolesList, setRolesList] = useState<Role[]>([]);



  const { data: placementDetail, isLoading: isDetailLoading } = usePlacementDetailQuery(id, !authLoading && Boolean(id));
  const updatePlacementMutation = useUpdatePlacementMutation();
  const assignRoleMutation = useAssignRoleMutation();

  const {
    register,
    handleSubmit,
    setValue,
    control,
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


  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery({ per_page: 100 });
  const { data: supervisorsData, isLoading: isLoadingSups } = useSupervisorsQuery({ per_page: 100 });
  const { data: usersData, isLoading: isLoadingUsers } = useUsersQuery({ per_page: 100 });
  const { data: recommendedCompaniesRes } = useRecommendedCompaniesQuery(
    { per_page: 5, major_id: selectedMajorId || undefined },
    placementType === "Industry" && !!selectedMajorId
  );

  const allPeriods: InternshipPeriod[] = useMemo(() => periodsData?.data || [], [periodsData]);
  const rawSupervisors: SchoolSupervisor[] = useMemo(() => supervisorsData?.data || [], [supervisorsData]);
  const rawUsers: User[] = useMemo(() => usersData?.data || [], [usersData]);
  const recommendedCompanies = useMemo(() => recommendedCompaniesRes?.data || [], [recommendedCompaniesRes]);

  const allSupervisors = useMemo(() => {
    return rawSupervisors.map((s) => {
      const u = rawUsers.find((user) => user.id === s.user_id);
      return { ...s, roles: u?.roles || s.roles || [] };
    });
  }, [rawSupervisors, rawUsers]);

  const isLoadingMetadata = isLoadingPeriods || isLoadingSups || isLoadingUsers;

  const fetchStudentOptions = useCallback(async ({ search: query, per_page = 20 }: { search: string, per_page?: number }): Promise<AsyncSelectOption<{ major_id?: number }>[]> => {
    const res = await academicService.getStudents({ search: query, per_page });
    const list = res.data?.data || [];
    return list.map((s: Student) => ({
      value: String(s.id),
      label: s.full_name || "Siswa",
      sublabel: `NIS: ${s.nis || s.student_number || "-"}`,
      raw: { major_id: s.major_id || s.class?.major_id || s.class?.major?.id },
    }));
  }, []);

  const fetchSupervisorOptions = useCallback(
    async ({ search: query, per_page = 20 }: { search: string, per_page?: number }) => {
      try {
        let rList = rolesList;
        if (rList.length === 0) {
          const rRes = await userService.getRoles();
          const data = rRes.data as { data?: Role[] } | Role[];
          rList = (Array.isArray(data) ? data : (data?.data || [])) as Role[];
        }
        const targetRole = rList.find((r) => r.name === "Pembimbing Sekolah" || r.name.toLowerCase().includes("pembimbing"));
        if (!targetRole?.id) return [];

        const [usersRes, supervisorsRes] = await Promise.all([
          userService.getUsers({ role_id: targetRole.id, search: query, per_page }),
          academicService.getSupervisors({ per_page: 100 }),
        ]);

        const usersList: User[] = usersRes.data?.data || [];
        const supervisorsList: SchoolSupervisor[] = supervisorsRes.data?.data || [];

        return usersList
          .map((u: User) => {
            const s = supervisorsList.find((x) => Number(x.user_id) === u.id);
            if (!s) return null;
            return {
              value: String(s.id),
              label: u.full_name,
              sublabel: `NIP: ${s.employee_number || "-"}`,
            };
          })
          .filter(Boolean) as { value: string; label: string; sublabel: string }[];
      } catch (err) {
        console.error("Gagal memuat opsi Pembimbing Sekolah:", err);
        return [];
      }
    },
    [rolesList]
  );

  const fetchTemplateOptions = useCallback(async ({ search: query, per_page = 20 }: { search: string, per_page?: number }) => {
    const res = await assessmentService.getSchoolTemplates({ search: query, per_page });
    const list = res.data?.data || [];
    return list.map((t: SchoolAssessmentTemplate) => ({
      value: String(t.id),
      label: t.name,
    }));
  }, []);

  const fetchCompanyOptions = useCallback(async ({ search: query, per_page = 20 }: { search: string, per_page?: number }) => {
    const res = await companyService.getSchoolCompanies({ search: query, per_page });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({
      value: String(c.id),
      label: c.name,
      sublabel: `Kuota: ${c.student_quota || 0}`,
    }));
  }, []);

  useEffect(() => {
    if (isAssignRoleModalOpen && rolesList.length === 0) {
      userService
        .getRoles()
        .then((res) => {
          setRolesList(res.data?.data || []);
        })
        .catch((err) => console.error(err));
    }
  }, [isAssignRoleModalOpen, rolesList.length]);

  const ineligibleSupervisors = allSupervisors.filter((s) => {
    const roles = s.roles || [];
    return !roles.some(r => typeof r === "string" ? r === "Pembimbing Sekolah" : (r as Role).name === "Pembimbing Sekolah");
  });

  useEffect(() => {
    if (placementDetail) {
      const studentVal = placementDetail.student?.id || placementDetail.student_id;
      const periodVal = placementDetail.internship_period?.id || placementDetail.internship_period_id;
      const companyVal = placementDetail.company?.id || placementDetail.company_id;
      const supervisorVal = placementDetail.school_supervisor?.id || placementDetail.school_supervisor_id;
      const templateVal = placementDetail.school_assessment_template?.id || placementDetail.school_assessment_template_id;

      (async () => {
        setValue("student_id", studentVal ? Number(studentVal) : 0);
        setStudentLabel(placementDetail.student?.full_name || "");
        const majorId = placementDetail.student?.major_id || placementDetail.student?.class?.major_id || placementDetail.student?.class?.major?.id;
        if (majorId) setSelectedMajorId(Number(majorId));
        
        setValue("internship_period_id", periodVal ? Number(periodVal) : 0);
        setValue("placement_type", (placementDetail.placement_type as "Industry" | "Entrepreneurship") || "Industry");
        setValue("company_id", companyVal ? Number(companyVal) : 0);
        setCompanyLabel(placementDetail.company?.name || "");
        setValue("school_supervisor_id", supervisorVal ? Number(supervisorVal) : 0);
        const supervisorObj = placementDetail.school_supervisor as { full_name?: string; user?: { full_name?: string } } | null;
        setSchoolSupervisorLabel(supervisorObj?.full_name || "");
        setValue("school_assessment_template_id", templateVal ? Number(templateVal) : 0);
        setAssessmentTemplateLabel(placementDetail.school_assessment_template?.name || "");
        setValue("start_date", placementDetail.start_date || "");
        setValue("end_date", placementDetail.end_date || "");
        setValue("status", placementDetail.status || "");
        setValue("notes", placementDetail.notes || "");
      })();
    }
  }, [placementDetail, setValue]);

  const onSubmit = async (data: PlacementInput) => {
    if (data.placement_type === "Industry" && !data.company_id) {
      toast.info("Perusahaan Mitra wajib dipilih untuk tipe penempatan Industri.");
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

  const handleAssignRole = async () => {
    if (!selectedUserToAssign) return;

    const psRole = rolesList.find((r) => r.name === "Pembimbing Sekolah");
    if (!psRole) {
      toast.error("Role Pembimbing Sekolah tidak ditemukan di sistem.");
      return;
    }

    const targetSupervisor = allSupervisors.find((s) => String(s.id) === selectedUserToAssign);
    if (!targetSupervisor?.user_id) {
      toast.error("ID Pengguna tidak valid.");
      return;
    }

    setIsAssigningRole(true);
    try {
      const existingRoles = (targetSupervisor.roles as string[]) || [];
      const roleIdsToKeep = rolesList.filter((r) => existingRoles.includes(r.name)).map((r) => r.id);

      const payload: AssignRolePayload = {
        role_ids: [...roleIdsToKeep, psRole.id],
      };

      if (targetSupervisor.employee_number) {
        payload.nip = targetSupervisor.employee_number;
      }

      await assignRoleMutation.mutateAsync({ id: Number(targetSupervisor.user_id), payload });

      setValue("school_supervisor_id", targetSupervisor.id);
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");

    } finally {
      setIsAssigningRole(false);
    }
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
            onSubmit={handleSubmit(onSubmit, (formErrors) => {
              const firstKey = Object.keys(formErrors)[0];
              const firstErr = formErrors[firstKey as keyof typeof formErrors];
              if (firstErr?.message) {
                toast.error(String(firstErr.message));
              } else {
                toast.error("Mohon periksa kembali kelengkapan form.");
              }
            })}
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
                        setSelectedMajorId(opt.raw.major_id);
                      } else {
                        setSelectedMajorId(undefined);
                      }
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
                  ]}
                />
              </div>

              {placementType === "Industry" ? (
                <div>
                  <AsyncSelect
                    label="Perusahaan Mitra *"
                    placeholder="Ketik nama perusahaan mitra..."
                    value={companyId || ""}
                    initialLabel={companyLabel}
                    onChange={(val, opt) => {
                      setValue("company_id", Number(val));
                      setCompanyLabel(opt?.label || "");
                    }}
                    fetchOptions={fetchCompanyOptions}
                    error={errors.company_id?.message}
                  />
                  {recommendedCompanies.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2 items-center">
                      <span className="text-xs text-text-muted">Rekomendasi:</span>
                      {recommendedCompanies.map((c) => (
                        <div 
                          key={c.id} 
                          onClick={() => {
                            setValue("company_id", Number(c.id));
                            setCompanyLabel(c.name);
                          }}
                        >
                          <Badge 
                            variant="neutral" 
                            className="cursor-pointer hover:bg-navy hover:text-white transition-colors"
                          >
                            {c.name}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden"></div>
              )}

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-medium text-navy">Guru Pembimbing Sekolah *</label>
                  <button
                    type="button"
                    onClick={() => setIsAssignRoleModalOpen(true)}
                    className="text-xs text-primary font-medium flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <PlusCircle size={12} />
                    Tugaskan Role
                  </button>
                </div>
                <AsyncSelect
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
                <p className="text-xs text-text-muted mt-1.5">
                  Hanya menampilkan guru yang memiliki role Pembimbing Sekolah.
                </p>
              </div>

              <div className="space-y-1.5">
                <AsyncSelect
                  label="Template Penilaian Sekolah *"
                  placeholder="Ketik nama template penilaian..."
                  value={assessmentTemplateId || ""}
                  initialLabel={assessmentTemplateLabel}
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
                      case "Draft": return "Draft";
                      case "Pending": return "Menunggu Persetujuan (Pending)";
                      case "Active": return "Aktif";
                      case "Completed": return "Selesai";
                      case "Cancelled": return "Dibatalkan";
                      case "Dropped": return "Dropped";
                      default: return statusVal || "-";
                    }
                  })()}
                </div>
                {/* Hidden input to keep form value intact when submitting */}
                <input type="hidden" {...register("status")} />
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
                variant="outline"
                size="sm"
                onClick={() => router.push("/dashboard/school/placements")}
                disabled={updatePlacementMutation.isPending}
                className="flex items-center gap-1.5"
              >
                <X size={14} />
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="solid"
                  size="sm"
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

        <Modal
          isOpen={isAssignRoleModalOpen}
          onClose={() => {
            setIsAssignRoleModalOpen(false);
            setSelectedUserToAssign("");
          }}
          title="Tugaskan Role Pembimbing Sekolah"
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-sm text-text-muted">
              Pilih guru yang ingin Anda jadikan Pembimbing Sekolah. Sistem akan secara otomatis menambahkan role tersebut kepada pengguna.
            </p>
            <Select
              label="Pilih Guru"
              value={selectedUserToAssign}
              onChange={(e) => setSelectedUserToAssign(e.target.value)}
              options={[
                { value: "", label: "-- Pilih Guru --" },
                ...ineligibleSupervisors.map((s) => ({
                  value: String(s.id),
                  label: `${s.full_name || s.user?.full_name || "Guru"} ${
                    s.employee_number ? `(${s.employee_number})` : ""
                  }`,
                })),
              ]}
            />
            {ineligibleSupervisors.length === 0 && (
              <p className="text-xs text-amber mt-1">Semua guru sudah memiliki role Pembimbing Sekolah.</p>
            )}
          </div>
          <div className="flex items-center justify-end mt-6 pt-4 border-t border-border gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsAssignRoleModalOpen(false);
                setSelectedUserToAssign("");
              }}
              disabled={isAssigningRole}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="solid"
              size="sm"
              onClick={handleAssignRole}
              disabled={isAssigningRole || !selectedUserToAssign}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 size={14} />
              {isAssigningRole ? "Memproses..." : "Tugaskan"}
            </Button>
          </div>
        </Modal>
      </div>
    </PermissionGate>
  );
}
