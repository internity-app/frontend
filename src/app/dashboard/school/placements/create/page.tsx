"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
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
import Modal from "@/components/ui/Modal";
import PermissionGate from "@/components/auth/PermissionGate";
import { academicService, assessmentService, userService, placementService } from "@/services";
import { Student, InternshipPeriod, Company, Role, SchoolAssessmentTemplate, User, StorePlacementPayload, SchoolSupervisor } from "@/types";
import { MapPin, Save, Info, PlusCircle, CheckCircle2, RefreshCw } from "lucide-react";
import { useCreatePlacementMutation } from "@/hooks/mutations/usePlacementMutations";
import { useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { useAssignRoleMutation } from "@/hooks/mutations/useUserMutations";

import Badge from "@/components/ui/Badge";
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
  const assignRoleMutation = useAssignRoleMutation();

  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false);
  const [selectedUserToAssign, setSelectedUserToAssign] = useState("");
  
  const [isAssigningRole, setIsAssigningRole] = useState(false);
  const [rolesList, setRolesList] = useState<Role[]>([]);
  const [supervisors, setSupervisors] = useState<SchoolSupervisor[]>([]);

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


  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery({ per_page: 100 });
      const { data: recommendedCompaniesRes } = useRecommendedCompaniesQuery(
    { per_page: 5, major_id: selectedMajorId || undefined },
    placementType === "Industry" && !!selectedMajorId
  );

  const allPeriods: InternshipPeriod[] = useMemo(() => periodsData?.data || [], [periodsData]);
      const recommendedCompanies = useMemo(() => recommendedCompaniesRes?.data || [], [recommendedCompaniesRes]);

  
  const isLoadingMetadata = isLoadingPeriods;

  
  const fetchSupervisors = useCallback(async () => {
    try {
      const [supervisorsRes, usersRes] = await Promise.all([
        academicService.getSupervisors({ per_page: 100 }),
        userService.getUsers({ per_page: 100 }),
      ]);
      const usersData = (usersRes.data?.data || []) as User[];
      const mapped: SchoolSupervisor[] = (supervisorsRes.data?.data || []).map((s: SchoolSupervisor) => {
        const u = usersData.find((user) => user.id === s.user_id);
        const rolesListMapped = (u?.roles || []).map((r) => (typeof r === "string" ? r : r.name));
        return { ...s, roles: rolesListMapped };
      });
      setSupervisors(mapped);
    } catch {
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      await fetchSupervisors();
      try {
        const res = await userService.getRoles();
        if (isMounted) setRolesList(res.data?.data || []);
      } catch (err) {
        console.error(err);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [fetchSupervisors]);

  const ineligibleSupervisors = useMemo(() => {
    return supervisors.filter((s: SchoolSupervisor) => {
      const roles = s.roles || [];
      return !roles.includes("Pembimbing Sekolah");
    });
  }, [supervisors]);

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

  const fetchCompanyOptions = useCallback(async ({ search: query }: { search: string }) => {
    if (!selectedMajorId) return [];
    try {
      const res = await placementService.getRecommendedCompanies({ major_id: selectedMajorId });
      const list = res.data?.data || [];
      const filtered = list.filter((c: Company) =>
        c.name.toLowerCase().includes(query.toLowerCase())
      );
      return filtered.map((c: Company) => ({
        value: String(c.id),
        label: c.name,
        sublabel: `Kuota: ${c.student_quota || 0}`,
      }));
    } catch {
      return [];
    }
  }, [selectedMajorId]);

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

        const usersRes = await userService.getUsers({ role_id: targetRole.id, search: query, per_page });

        const usersList: User[] = usersRes.data?.data || [];
        const supPromises = usersList.map(u => academicService.getSupervisors({ search: u.full_name, per_page: 5 }).then(res => res.data?.data?.find(s => s.user_id === u.id)));
        const resolvedSups = await Promise.all(supPromises);

        return usersList.map((u: User, idx: number) => {
          const s = resolvedSups[idx];
          if (!s) return null;
          return { value: String(s.id), label: u.full_name, sublabel: `NIP: ${s.employee_number || "-"}` };
        }).filter(Boolean) as { value: string; label: string; sublabel: string }[];
      } catch {
        return [];
      }
    },
    [rolesList]
  );

  const fetchTemplateOptions = useCallback(async ({ search: query, per_page = 20 }: { search: string, per_page?: number }) => {
    try {
      const res = await assessmentService.getSchoolTemplates({ search: query, per_page, major_id: selectedMajorId });
      const list = res.data?.data || [];
      return list.map((t: SchoolAssessmentTemplate) => ({
        value: String(t.id),
        label: t.name,
      }));
    } catch {
      return [];
    }
  }, [selectedMajorId]);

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
        status: data.status,
        notes: data.notes?.trim() || null,
      };

      await createPlacementMutation.mutateAsync(payload);
      router.push("/dashboard/school/placements");
    } finally {}
  };

  const handleAssignRole = async () => {
    if (!selectedUserToAssign) return;

    const psRole = rolesList.find((r) => r.name === "Pembimbing Sekolah");
    if (!psRole) {
      return;
    }

    const targetSupervisor = supervisors.find((s) => String(s.id) === selectedUserToAssign);
    if (!targetSupervisor?.user_id) {
      return;
    }

    try {
      setIsAssigningRole(true);
      const payload = {
        role_ids: [psRole.id],
        action: "attach" as const,
      };

      await assignRoleMutation.mutateAsync({ id: Number(targetSupervisor.user_id), payload });
      
      await fetchSupervisors();

      setValue("school_supervisor_id", targetSupervisor.id);
      setSchoolSupervisorLabel(targetSupervisor.full_name || targetSupervisor.user?.full_name || "Guru");
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");
    } catch (error) {
      console.error(error);
    } finally {
      setIsAssigningRole(false);
    }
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
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy">Guru Pembimbing Sekolah *</label>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsAssignRoleModalOpen(true)}
                    className="text-xs text-blue font-semibold flex items-center gap-1 hover:underline cursor-pointer p-0 h-auto"
                  >
                    <PlusCircle size={12} />
                    Tugaskan Role
                  </Button>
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
                <Select
                  label="Status Awal Penempatan *"
                  id="status"
                  {...register("status")}
                  error={errors.status?.message}
                  options={
                    placementType === "Industry"
                      ? [
                          { value: "Draft", label: "Draf" },
                          { value: "Pending", label: "Menunggu Persetujuan Perusahaan" },
                        ]
                      : [
                          { value: "Draft", label: "Draf" },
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

        <Modal
          isOpen={isAssignRoleModalOpen}
          onClose={() => {
            setIsAssignRoleModalOpen(false);
            setSelectedUserToAssign("");
          }}
          title="Tugaskan Role Pembimbing Sekolah ke Guru Sekolah"
          size="md"
          isSubmitting={assignRoleMutation.isPending}
        >
          <div className="space-y-4">
            <p className="text-xs text-text-muted">
              Pilih guru sekolah yang <strong>belum memiliki role Pembimbing Sekolah</strong> untuk diberikan akses role tersebut di sistem.
            </p>
            <Select
              label="Pilih Guru Sekolah (Belum Memiliki Role Pembimbing Sekolah)"
              value={selectedUserToAssign}
              onChange={(e) => setSelectedUserToAssign(e.target.value)}
              options={[
                { value: "", label: "-- Pilih Guru Sekolah --" },
                ...ineligibleSupervisors.map((s: SchoolSupervisor) => ({
                  value: String(s.id),
                  label: `${s.full_name || s.user?.full_name || "Guru"} ${s.employee_number ? `(${s.employee_number})` : ""}`,
                })),
              ]}
            />
            {ineligibleSupervisors.length === 0 && (
              <p className="text-xs text-amber mt-1">Semua guru sudah memiliki role Pembimbing Sekolah.</p>
            )}
            <div className="flex items-center justify-end pt-4 border-t border-border gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsAssignRoleModalOpen(false);
                  setSelectedUserToAssign("");
                }}
                disabled={assignRoleMutation.isPending || isAssigningRole}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="solid"
                size="sm"
                onClick={handleAssignRole}
                disabled={assignRoleMutation.isPending || isAssigningRole || !selectedUserToAssign}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 size={14} />
                {assignRoleMutation.isPending ? "Menugaskan..." : "Tugaskan Role"}
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </PermissionGate>
  );
}

