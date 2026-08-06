"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { placementSchema, PlacementInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Modal from "@/components/ui/Modal";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { InternshipPlacement, Student, InternshipPeriod, Company, Role, AssessmentTemplate, User } from "@/types";
import { MapPin, Save, X, Info, RefreshCw, PlusCircle, CheckCircle2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { placementService, academicService, companyService, assessmentService, userService } from "@/services";

export default function EditPlacementPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();

  const id = params?.id ? parseInt(params.id as string) : 0;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const [studentLabel, setStudentLabel] = useState("");
  const [companyLabel, setCompanyLabel] = useState("");
  const [schoolSupervisorLabel, setSchoolSupervisorLabel] = useState("");
  const [assessmentTemplateLabel, setAssessmentTemplateLabel] = useState("");

  const canUpdate = hasPermission("placements:update");

  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false);
  const [selectedUserToAssign, setSelectedUserToAssign] = useState("");
  const [isAssigningRole, setIsAssigningRole] = useState(false);
  const [rolesList, setRolesList] = useState<Role[]>([]);

  const [placementDetail, setPlacementDetail] = useState<InternshipPlacement | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const [allPeriods, setAllPeriods] = useState<InternshipPeriod[]>([]);
  const [allSupervisors, setAllSupervisors] = useState<Record<string, unknown>[]>([]);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(true);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PlacementInput>({
    resolver: zodResolver(placementSchema),
    defaultValues: {
      student_id: "",
      internship_period_id: "",
      placement_type: "Industry",
      company_id: "",
      school_supervisor_id: "",
      school_assessment_template_id: "",
      start_date: "",
      end_date: "",
      status: "Pending",
      notes: "",
    },
  });

  const placementType = watch("placement_type");
  const studentId = watch("student_id");
  const companyId = watch("company_id");
  const schoolSupervisorId = watch("school_supervisor_id");
  const assessmentTemplateId = watch("school_assessment_template_id");

  useEffect(() => {
    setHeaderTitle("Penempatan Siswa > Edit Penempatan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (authLoading || !id) return;
    let isMounted = true;
    const fetchAllData = async () => {
      try {
        setIsDetailLoading(true);
        setIsLoadingMetadata(true);
        setIsError(false);

        const [detailRes, periodsRes, supervisorsRes, templatesRes, usersRes] = await Promise.all([
          placementService.getPlacements({ id }),
          academicService.getInternshipPeriods({ per_page: 20 }),
          academicService.getSupervisors({ per_page: 20 }),
          assessmentService.getSchoolTemplates({ per_page: 20 }),
          userService.getUsers({ per_page: 20 }),
        ]);

        if (!isMounted) return;

        const rawPlacements = (detailRes.data as unknown as Record<string, unknown>)?.data || [];
        const placementsArray = Array.isArray(rawPlacements)
          ? rawPlacements
          : (((rawPlacements as Record<string, unknown>)?.data as InternshipPlacement[]) || []);
        const detail = Array.isArray(placementsArray) ? placementsArray.find((p: InternshipPlacement) => p.id === id) || placementsArray[0] : null;
        if (!detail) throw new Error("Penempatan tidak ditemukan.");

        setPlacementDetail(detail as InternshipPlacement);
        setAllPeriods(periodsRes.data?.data || []);

        const usersObj = usersRes.data as Record<string, unknown>;
        const rawUsers = (Array.isArray(usersObj?.data) ? usersObj.data : Array.isArray(usersRes.data) ? usersRes.data : []) as Record<string, unknown>[];

        const supsObj = supervisorsRes.data as Record<string, unknown>;
        const rawSupervisors = (Array.isArray(supsObj?.data) ? supsObj.data : Array.isArray(supervisorsRes.data) ? supervisorsRes.data : []) as Record<string, unknown>[];

        const mappedSupervisors = rawSupervisors.map((s: Record<string, unknown>) => {
          const u = rawUsers.find((user: Record<string, unknown>) => user.id === s.user_id);
          return { ...s, roles: u?.roles || s.roles || [] };
        });
        setAllSupervisors(mappedSupervisors);
      } catch (err) {
        console.error("Gagal memuat data penempatan:", err);
        if (isMounted) setIsError(true);
      } finally {
        if (isMounted) {
          setIsDetailLoading(false);
          setIsLoadingMetadata(false);
        }
      }
    };

    fetchAllData();
    return () => {
      isMounted = false;
    };
  }, [id, authLoading]);

  const fetchStudentOptions = useCallback(async (query: string) => {
    const res = await academicService.getStudents({ search: query, per_page: 20 });
    const list = res.data?.data || [];
    return list.map((s: Student) => ({
      value: String(s.id),
      label: s.full_name || ((s.user as unknown as Record<string, unknown>)?.full_name as string) || "Siswa",
      sublabel: `NIS: ${s.student_number || "-"}`,
    }));
  }, []);

  const fetchSupervisorOptions = useCallback(
    async (query: string) => {
      try {
        let rList = rolesList;
        if (rList.length === 0) {
          const rRes = await userService.getRoles();
          const rObj = rRes.data as Record<string, unknown>;
          rList = (Array.isArray(rObj?.data) ? rObj.data : Array.isArray(rRes.data) ? rRes.data : []) as Role[];
        }
        const targetRole = rList.find((r) => r.name === "Pembimbing Sekolah" || r.name.toLowerCase().includes("pembimbing"));
        if (!targetRole?.id) return [];

        const [usersRes, supervisorsRes] = await Promise.all([
          userService.getUsers({ role_id: targetRole.id, search: query, per_page: 20 }),
          academicService.getSupervisors({ per_page: 20 }),
        ]);

        const uObj = usersRes.data as Record<string, unknown>;
        const usersList = (Array.isArray(uObj?.data) ? uObj.data : Array.isArray(usersRes.data) ? usersRes.data : []) as User[];

        const sObj = supervisorsRes.data as Record<string, unknown>;
        const supervisorsList = (Array.isArray(sObj?.data) ? sObj.data : Array.isArray(supervisorsRes.data) ? supervisorsRes.data : []) as Record<string, unknown>[];

        return usersList
          .map((u: User) => {
            const s = supervisorsList.find((x) => Number(x.user_id) === u.id);
            if (!s) return null;
            return {
              value: String(s.id),
              label: u.full_name,
              sublabel: `NIP: ${(s.employee_number as string) || "-"}`,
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

  const fetchTemplateOptions = useCallback(async (query: string) => {
    const res = await assessmentService.getSchoolTemplates({ search: query, per_page: 20 });
    const list = res.data?.data || [];
    return list.map((t: AssessmentTemplate) => ({
      value: String(t.id),
      label: t.name,
    }));
  }, []);

  const fetchCompanyOptions = useCallback(async (query: string) => {
    const res = await companyService.getCompanies({ search: query, per_page: 20 });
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
          const resObj = res.data as Record<string, unknown>;
          const rolesData = Array.isArray(resObj?.data) ? resObj.data : Array.isArray(res.data) ? res.data : [];
          setRolesList(rolesData as Role[]);
        })
        .catch((err) => console.error(err));
    }
  }, [isAssignRoleModalOpen, rolesList.length]);

  const ineligibleSupervisors = allSupervisors.filter((s: Record<string, unknown>) => {
    const roles = (s.roles as string[]) || [];
    return !roles.includes("Pembimbing Sekolah");
  });

  useEffect(() => {
    if (placementDetail) {
      const pDetailObj = placementDetail as unknown as Record<string, unknown>;
      const studentVal = placementDetail.student?.id || pDetailObj.student_id;
      const periodVal = placementDetail.internship_period?.id || pDetailObj.internship_period_id;
      const companyVal = placementDetail.company?.id || pDetailObj.company_id;
      const supervisorVal = placementDetail.school_supervisor?.id || pDetailObj.school_supervisor_id;
      const templateVal = placementDetail.school_assessment_template?.id || pDetailObj.school_assessment_template_id;

      setValue("student_id", studentVal ? String(studentVal) : "");
      setStudentLabel(placementDetail.student?.full_name || "");
      setValue("internship_period_id", periodVal ? String(periodVal) : "");
      setValue("placement_type", (placementDetail.placement_type as "Industry" | "Entrepreneurship") || "Industry");
      setValue("company_id", companyVal ? String(companyVal) : "");
      setCompanyLabel(placementDetail.company?.name || "");
      setValue("school_supervisor_id", supervisorVal ? String(supervisorVal) : "");
      setSchoolSupervisorLabel(((placementDetail.school_supervisor as Record<string, unknown>)?.full_name as string) || "");
      setValue("school_assessment_template_id", templateVal ? String(templateVal) : "");
      setAssessmentTemplateLabel(placementDetail.school_assessment_template?.name || "");
      setValue("start_date", placementDetail.start_date || "");
      setValue("end_date", placementDetail.end_date || "");
      setValue("status", placementDetail.status || "Pending");
      setValue("notes", placementDetail.notes || "");
    }
  }, [placementDetail, setValue]);

  const onSubmit = async (data: PlacementInput) => {
    if (isSubmittingRef.current) return;

    if (data.placement_type === "Industry" && !data.company_id) {
      toast.info("Perusahaan Mitra wajib dipilih untuk tipe penempatan Industri.");
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const payload: Record<string, unknown> = {
        student_id: parseInt(data.student_id),
        internship_period_id: parseInt(data.internship_period_id),
        placement_type: data.placement_type,
        company_id: data.placement_type === "Industry" && data.company_id ? parseInt(data.company_id) : null,
        school_supervisor_id: parseInt(data.school_supervisor_id),
        school_assessment_template_id: parseInt(data.school_assessment_template_id),
        start_date: data.start_date,
        end_date: data.end_date,
        status: data.status,
        notes: data.notes?.trim() || null,
      };

      await placementService.updatePlacement(id, payload);
      sessionStorage.setItem("alert_message_success", "Data penempatan PKL berhasil diperbarui.");
      router.push("/dashboard/placements");
    } catch (err: unknown) {
      console.error("Gagal memperbarui penempatan:", err);
      toast.error(getErrorMessage(err));
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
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

      const payload: Record<string, unknown> = {
        role_ids: [...roleIdsToKeep, psRole.id],
      };

      if (targetSupervisor.employee_number) {
        payload.nip = targetSupervisor.employee_number;
      }

      await userService.updateUser(targetSupervisor.user_id as number | string, payload);
      toast.success("Role Pembimbing Sekolah berhasil ditambahkan kepada pengguna.");

      setValue("school_supervisor_id", String(targetSupervisor.id));
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");

      userService.getUsers({ per_page: 20 }).then((usersRes) => {
        const usersObj = usersRes.data as Record<string, unknown>;
        const rawUsers = (Array.isArray(usersObj?.data) ? usersObj.data : Array.isArray(usersRes.data) ? usersRes.data : []) as Record<string, unknown>[];
        setAllSupervisors((prev) =>
          prev.map((s) => {
            const u = rawUsers.find((user: Record<string, unknown>) => user.id === s.user_id);
            return { ...s, roles: u?.roles || [] };
          })
        );
      });
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsAssigningRole(false);
    }
  };

  if (authLoading || isLoadingMetadata || isDetailLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={24} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  if (isError || !placementDetail) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <p className="text-zinc-500">Gagal memuat data penempatan atau ID tidak ditemukan.</p>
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
          backUrl="/dashboard/placements"
          icon={MapPin}
        />

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="rounded-lg bg-zinc-50 border border-zinc-200 p-4 flex gap-3 items-start">
              <Info size={20} className="text-zinc-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="text-sm font-bold text-zinc-900">Ketentuan Penempatan Sekolah</span>
                <p className="text-sm text-zinc-500 leading-relaxed">
                  Sekolah hanya menentukan Perusahaan Mitra induk. Cabang spesifik, pembimbing lapangan (DUDI), dan jadwal kerja siswa akan dikonfigurasikan kemudian langsung oleh Pembimbing Perusahaan terkait.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <AsyncSelect
                  label="Siswa PKL *"
                  placeholder="Ketik nama atau NIS siswa..."
                  value={studentId}
                  initialLabel={studentLabel}
                  onChange={(val, opt) => {
                    setValue("student_id", val);
                    setStudentLabel(opt?.label || "");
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
                    ...allPeriods.map((p: InternshipPeriod) => ({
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
                    { value: "Industry", label: "Kemitraan Industri (DUDI)" },
                    { value: "Entrepreneurship", label: "Wirausaha / Mandiri" },
                  ]}
                />
              </div>

              {placementType === "Industry" ? (
                <div>
                  <AsyncSelect
                    label="Perusahaan Mitra (DUDI) *"
                    placeholder="Ketik nama perusahaan mitra..."
                    value={companyId || ""}
                    initialLabel={companyLabel}
                    onChange={(val, opt) => {
                      setValue("company_id", val);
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
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-medium text-zinc-700">Guru Pembimbing Sekolah *</label>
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
                  value={schoolSupervisorId}
                  initialLabel={schoolSupervisorLabel}
                  onChange={(val, opt) => {
                    setValue("school_supervisor_id", val);
                    setSchoolSupervisorLabel(opt?.label || "");
                  }}
                  fetchOptions={fetchSupervisorOptions}
                  error={errors.school_supervisor_id?.message}
                />
                <p className="text-xs text-zinc-500 mt-1.5">
                  Hanya menampilkan guru yang memiliki role Pembimbing Sekolah.
                </p>
              </div>

              <div className="space-y-1.5">
                <AsyncSelect
                  label="Template Penilaian Sidang (Sekolah) *"
                  placeholder="Ketik nama template penilaian..."
                  value={assessmentTemplateId}
                  initialLabel={assessmentTemplateLabel}
                  onChange={(val, opt) => {
                    setValue("school_assessment_template_id", val);
                    setAssessmentTemplateLabel(opt?.label || "");
                  }}
                  fetchOptions={fetchTemplateOptions}
                  error={errors.school_assessment_template_id?.message}
                />
                <p className="text-xs text-zinc-500">
                  Plotting tidak terblokir meskipun perusahaan belum memiliki template.
                </p>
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
                  label="Status Penempatan *"
                  id="status"
                  {...register("status")}
                  error={errors.status?.message}
                  options={[
                    { value: "Active", label: "Aktif Melaksanakan PKL (Active)" },
                    { value: "Pending", label: "Menunggu Persetujuan (Pending)" },
                    { value: "Completed", label: "Selesai PKL (Completed)" },
                    { value: "Cancelled", label: "Dibatalkan (Cancelled)" },
                  ]}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-sm font-bold text-zinc-950">Catatan / Deskripsi Tambahan</label>
                <textarea
                  id="notes"
                  {...register("notes")}
                  placeholder="Tuliskan keterangan penempatan jika ada..."
                  rows={3}
                  className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-base text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-zinc-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => router.push("/dashboard/placements")}
                disabled={isSubmitting}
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
                  disabled={isSubmitting}
                  isLoading={isSubmitting}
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
            <p className="text-sm text-zinc-600">
              Pilih guru yang ingin Anda jadikan Pembimbing Sekolah. Sistem akan secara otomatis menambahkan role tersebut kepada pengguna.
            </p>
            <Select
              label="Pilih Guru"
              value={selectedUserToAssign}
              onChange={(e) => setSelectedUserToAssign(e.target.value)}
              options={[
                { value: "", label: "-- Pilih Guru --" },
                ...ineligibleSupervisors.map((s: Record<string, unknown>) => ({
                  value: String(s.id),
                  label: `${(s.full_name as string) || ((s.user as Record<string, unknown>)?.full_name as string) || "Guru"} ${
                    s.employee_number ? `(${s.employee_number})` : ""
                  }`,
                })),
              ]}
            />
            {ineligibleSupervisors.length === 0 && (
              <p className="text-xs text-amber-600 mt-1">Semua guru sudah memiliki role Pembimbing Sekolah.</p>
            )}
          </div>
          <div className="flex items-center justify-end mt-6 pt-4 border-t border-zinc-100 gap-2">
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
