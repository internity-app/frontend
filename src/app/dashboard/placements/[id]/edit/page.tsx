"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Modal from "@/components/ui/Modal";
import { toast } from "@/lib/toast";
import { InternshipPlacement, Student, InternshipPeriod, Company, Role, AssessmentTemplate, User } from "@/types";
import { MapPin, Save, X, Info, RefreshCw, PlusCircle, CheckCircle2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { placementService, academicService, companyService, assessmentService, userService } from "@/services";

export default function EditPlacementPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();

  const id = params?.id ? parseInt(params.id as string) : 0;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  // Form Fields
  const [studentId, setStudentId] = useState("");
  const [studentLabel, setStudentLabel] = useState("");
  const [periodId, setPeriodId] = useState("");
  const [placementType, setPlacementType] = useState("Industry");
  const [companyId, setCompanyId] = useState("");
  const [companyLabel, setCompanyLabel] = useState("");
  const [schoolSupervisorId, setSchoolSupervisorId] = useState("");
  const [schoolSupervisorLabel, setSchoolSupervisorLabel] = useState("");
  const [assessmentTemplateId, setAssessmentTemplateId] = useState("");
  const [assessmentTemplateLabel, setAssessmentTemplateLabel] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("Pending");
  const [notes, setNotes] = useState("");

  const canUpdate = hasPermission("placements:update");

  // Quick Assign Role Modal state
  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false);
  const [selectedUserToAssign, setSelectedUserToAssign] = useState("");
  const [isAssigningRole, setIsAssigningRole] = useState(false);
  const [rolesList, setRolesList] = useState<Role[]>([]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Penempatan Siswa > Edit Penempatan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch placement detail & load dropdown options
  const [placementDetail, setPlacementDetail] = useState<InternshipPlacement | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const [allPeriods, setAllPeriods] = useState<InternshipPeriod[]>([]);
  const [allSupervisors, setAllSupervisors] = useState<Record<string, unknown>[]>([]);
  const [allTemplates, setAllTemplates] = useState<AssessmentTemplate[]>([]);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(true);

  useEffect(() => {
    if (authLoading || !id) return;
    let isMounted = true;
    const fetchAllData = async () => {
      try {
        setIsDetailLoading(true);
        setIsLoadingMetadata(true);
        setIsError(false);

        const [
          detailRes,
          periodsRes,
          supervisorsRes,
          templatesRes,
          usersRes
        ] = await Promise.all([
          placementService.getPlacements({ id }),
          academicService.getInternshipPeriods({ per_page: 10 }),
          academicService.getSupervisors({ per_page: 10 }),
          assessmentService.getSchoolTemplates({ per_page: 10 }),
          userService.getUsers({ per_page: 10 })
        ]);

        if (!isMounted) return;

        const rawPlacements = (detailRes.data as unknown as Record<string, unknown>)?.data || [];
        const placementsArray = Array.isArray(rawPlacements) ? rawPlacements : ((rawPlacements as Record<string, unknown>)?.data as InternshipPlacement[]) || [];
        const detail = Array.isArray(placementsArray) ? (placementsArray.find((p: InternshipPlacement) => p.id === id) || placementsArray[0]) : null;
        if (!detail) throw new Error("Penempatan tidak ditemukan.");

        setPlacementDetail(detail as InternshipPlacement);
        setAllPeriods(periodsRes.data?.data || []);
        setAllTemplates(templatesRes.data?.data || []);

        const usersData = (usersRes.data as unknown as Record<string, unknown>)?.data || [];
        const rawUsers = Array.isArray(usersData) ? usersData : ((usersData as Record<string, unknown>)?.data as Record<string, unknown>[]) || [];

        const supervisorsData = (supervisorsRes.data as unknown as Record<string, unknown>)?.data || [];
        const rawSupervisors = Array.isArray(supervisorsData) ? supervisorsData : ((supervisorsData as Record<string, unknown>)?.data as Record<string, unknown>[]) || [];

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
    return () => { isMounted = false; };
  }, [id, authLoading]);

  // Async option fetcher for Student (max 10 results per search)
  const fetchStudentOptions = useCallback(async (query: string) => {
    const res = await academicService.getStudents({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((s: Student) => ({
      value: String(s.id),
      label: s.full_name || ((s.user as unknown as Record<string, unknown>)?.full_name as string) || "Siswa",
      sublabel: `NIS: ${s.student_number || "-"}`
    }));
  }, []);

  // Async option fetcher for School Supervisor (Queried directly by role_id Pembimbing Sekolah)
  const fetchSupervisorOptions = useCallback(async (query: string) => {
    try {
      const rList = rolesList.length > 0 ? rolesList : ((await userService.getRoles()).data?.data || []) as Role[];
      const targetRole = rList.find(r => r.name === "Pembimbing Sekolah" || r.name.toLowerCase().includes("pembimbing"));
      if (!targetRole?.id) return [];

      const [usersRes, supervisorsRes] = await Promise.all([
        userService.getUsers({ role_id: targetRole.id, search: query, per_page: 20 }),
        academicService.getSupervisors()
      ]);

      const usersList = (usersRes.data?.data || usersRes.data || []) as User[];
      const supervisorsList = (supervisorsRes.data?.data || supervisorsRes.data || []) as Record<string, unknown>[];

      return usersList
        .map((u: User) => {
          const s = supervisorsList.find((x) => Number(x.user_id) === u.id);
          if (!s) return null;
          return {
            value: String(s.id),
            label: u.full_name,
            sublabel: `NIP: ${(s.employee_number as string) || "-"}`
          };
        })
        .filter(Boolean) as { value: string; label: string; sublabel: string }[];
    } catch (err) {
      console.error("Gagal memuat opsi Pembimbing Sekolah:", err);
      return [];
    }
  }, [rolesList]);

  // Async option fetcher for School Assessment Template
  const fetchTemplateOptions = useCallback(async (query: string) => {
    const res = await assessmentService.getSchoolTemplates({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((t: AssessmentTemplate) => ({
      value: String(t.id),
      label: t.name
    }));
  }, []);

  // Async option fetcher for Company (max 10 results per search)
  const fetchCompanyOptions = useCallback(async (query: string) => {
    const res = await companyService.getCompanies({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({
      value: String(c.id),
      label: c.name,
      sublabel: `Kuota: ${c.student_quota || 0}`
    }));
  }, []);

  // Fetch roles list when quick assign modal is opened
  useEffect(() => {
    if (isAssignRoleModalOpen && rolesList.length === 0) {
      userService.getRoles().then((res: { data?: { data?: Role[] } }) => {
        const rolesData = res.data?.data || res.data || [];
        setRolesList(Array.isArray(rolesData) ? (rolesData as Role[]) : []);
      }).catch(err => console.error(err));
    }
  }, [isAssignRoleModalOpen, rolesList.length]);

  const filteredTemplates = allTemplates;

  const eligibleSupervisors = allSupervisors.filter((s: Record<string, unknown>) => {
    const roles = (s.roles as string[]) || [];
    return roles.includes("Pembimbing Sekolah");
  });

  const ineligibleSupervisors = allSupervisors.filter((s: Record<string, unknown>) => {
    const roles = (s.roles as string[]) || [];
    return !roles.includes("Pembimbing Sekolah");
  });

  // Populate data when query completes
  useEffect(() => {
    if (placementDetail) {
      const studentVal = placementDetail.student?.id || (placementDetail as unknown as Record<string, unknown>).student_id;
      const periodVal = placementDetail.internship_period?.id || (placementDetail as unknown as Record<string, unknown>).internship_period_id;
      const companyVal = placementDetail.company?.id || (placementDetail as unknown as Record<string, unknown>).company_id;
      const supervisorVal = placementDetail.school_supervisor?.id || (placementDetail as unknown as Record<string, unknown>).school_supervisor_id;
      const templateVal = placementDetail.school_assessment_template?.id || (placementDetail as unknown as Record<string, unknown>).school_assessment_template_id;

      setStudentId(studentVal ? String(studentVal) : "");
      setStudentLabel(placementDetail.student?.full_name || "");
      setPeriodId(periodVal ? String(periodVal) : "");
      setPlacementType(placementDetail.placement_type || "Industry");
      setCompanyId(companyVal ? String(companyVal) : "");
      setCompanyLabel(placementDetail.company?.name || "");
      setSchoolSupervisorId(supervisorVal ? String(supervisorVal) : "");
      setSchoolSupervisorLabel(((placementDetail.school_supervisor as Record<string, unknown>)?.full_name as string) || "");
      setAssessmentTemplateId(templateVal ? String(templateVal) : "");
      setAssessmentTemplateLabel(placementDetail.school_assessment_template?.name || "");
      setStartDate(placementDetail.start_date || "");
      setEndDate(placementDetail.end_date || "");
      setStatus(placementDetail.status || "Pending");
      setNotes(placementDetail.notes || "");
    }
  }, [placementDetail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (!studentId) {
      toast.info("Siswa wajib dipilih.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (!periodId) {
      toast.info("Periode PKL wajib dipilih.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (placementType === "Industry" && !companyId) {
      toast.info("Perusahaan Mitra wajib dipilih untuk tipe penempatan Industri.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (!schoolSupervisorId) {
      toast.info("Guru Pembimbing Sekolah wajib dipilih.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (!assessmentTemplateId) {
      toast.info("Template Penilaian wajib dipilih.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (!startDate || !endDate) {
      toast.info("Tanggal Mulai dan Tanggal Selesai wajib ditentukan.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    try {
      const payload: Record<string, unknown> = {
        student_id: parseInt(studentId),
        internship_period_id: parseInt(periodId),
        placement_type: placementType,
        company_id: placementType === "Industry" && companyId ? parseInt(companyId) : null,
        school_supervisor_id: parseInt(schoolSupervisorId),
        school_assessment_template_id: parseInt(assessmentTemplateId),
        start_date: startDate,
        end_date: endDate,
        status: status,
        notes: notes.trim() || null
      };

      await placementService.updatePlacement(id, payload);

      sessionStorage.setItem("alert_message_success", "Data penempatan PKL berhasil diperbarui.");
      router.push("/dashboard/placements");
    } catch (err: unknown) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      console.error("Gagal memperbarui penempatan:", err);
      const axiosErr = err as { response?: { data?: { message?: string, errors?: Record<string, string[]> } } };
      const validationErrors = axiosErr.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (axiosErr.response?.data?.message || "Terjadi kesalahan saat menyimpan perubahan.");
      toast.error(errorText);
    }
  };

  const handleAssignRole = async () => {
    if (!selectedUserToAssign) return;
    
    const psRole = rolesList.find(r => r.name === "Pembimbing Sekolah");
    if (!psRole) {
      toast.error("Role Pembimbing Sekolah tidak ditemukan di sistem.");
      return;
    }

    const targetSupervisor = allSupervisors.find(s => String(s.id) === selectedUserToAssign);
    if (!targetSupervisor?.user_id) {
      toast.error("ID Pengguna tidak valid.");
      return;
    }

    setIsAssigningRole(true);
    try {
      const existingRoles = (targetSupervisor.roles as string[]) || [];
      const roleIdsToKeep = rolesList
        .filter(r => existingRoles.includes(r.name))
        .map(r => r.id);
      
      const payload: Record<string, unknown> = {
        role_ids: [...roleIdsToKeep, psRole.id]
      };
      
      if (targetSupervisor.employee_number) {
        payload.nip = targetSupervisor.employee_number;
      }

      await userService.updateUser(targetSupervisor.user_id as number | string, payload);
      toast.success("Role Pembimbing Sekolah berhasil ditambahkan kepada pengguna.");
      
      setSchoolSupervisorId(String(targetSupervisor.id));
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");
      
      userService.getUsers({ per_page: 10 }).then(usersRes => {
        const usersData = (usersRes.data as unknown as Record<string, unknown>)?.data || [];
        const rawUsers = Array.isArray(usersData) ? usersData : ((usersData as Record<string, unknown>)?.data as Record<string, unknown>[]) || [];
        setAllSupervisors(prev => prev.map(s => {
          const u = rawUsers.find((user: Record<string, unknown>) => user.id === s.user_id);
          return { ...s, roles: u?.roles || [] };
        }));
      });
    } catch (err: unknown) {
      console.error(err);
      toast.error("Terjadi kesalahan saat menugaskan role.");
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
        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Banner Informasi Aturan Plotting */}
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
            
            {/* Searchable Select Siswa (Default Limit 10 + Type to Search) */}
            <div className="space-y-1.5">
              <AsyncSelect
                label="Siswa PKL *"
                placeholder="Ketik nama atau NIS siswa..."
                value={studentId}
                initialLabel={studentLabel}
                onChange={(val, opt) => {
                  setStudentId(val);
                  setStudentLabel(opt?.label || "");
                }}
                fetchOptions={fetchStudentOptions}
              />
            </div>
            
            {/* Pilihan Periode */}
            <div>
              <Select
                label="Periode Pelaksanaan PKL *"
                value={periodId}
                onChange={(e) => setPeriodId(e.target.value)}
                required
                options={[
                  { value: "", label: "Pilih Periode" },
                  ...allPeriods.map((p: InternshipPeriod) => ({
                    value: String(p.id),
                    label: p.name
                  }))
                ]}
              />
            </div>

            {/* Tipe Penempatan */}
            <div>
              <Select
                label="Tipe Penempatan *"
                value={placementType}
                onChange={(e) => setPlacementType(e.target.value)}
                required
                options={[
                  { value: "Industry", label: "Kemitraan Industri (DUDI)" },
                  { value: "Entrepreneurship", label: "Wirausaha / Mandiri" }
                ]}
              />
            </div>

            {/* Searchable Select Perusahaan Mitra (Default Limit 10 + Type to Search) */}
            {placementType === "Industry" ? (
              <div>
                <AsyncSelect
                  label="Perusahaan Mitra (DUDI) *"
                  placeholder="Ketik nama perusahaan mitra..."
                  value={companyId}
                  initialLabel={companyLabel}
                  onChange={(val, opt) => {
                    setCompanyId(val);
                    setCompanyLabel(opt?.label || "");
                  }}
                  fetchOptions={fetchCompanyOptions}
                />
              </div>
            ) : (
              <div className="hidden"></div>
            )}

            {/* Guru Pembimbing */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-zinc-700">Guru Pembimbing Sekolah *</label>
                <button
                  type="button"
                  onClick={() => setIsAssignRoleModalOpen(true)}
                  className="text-xs text-primary font-medium flex items-center gap-1 hover:underline"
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
                  setSchoolSupervisorId(val);
                  setSchoolSupervisorLabel(opt?.label || "");
                }}
                fetchOptions={fetchSupervisorOptions}
              />
              <p className="text-xs text-zinc-500 mt-1.5">
                Hanya menampilkan guru yang memiliki role Pembimbing Sekolah.
              </p>
            </div>

            {/* Template Penilaian Sidang Sekolah */}
            <div className="space-y-1.5">
              <AsyncSelect
                label="Template Penilaian Sidang (Sekolah) *"
                placeholder="Ketik nama template penilaian..."
                value={assessmentTemplateId}
                initialLabel={assessmentTemplateLabel}
                onChange={(val, opt) => {
                  setAssessmentTemplateId(val);
                  setAssessmentTemplateLabel(opt?.label || "");
                }}
                fetchOptions={fetchTemplateOptions}
              />
              <p className="text-xs text-zinc-500">
                Plotting tidak terblokir meskipun perusahaan belum memiliki template (template industri dipilih langsung oleh Pembimbing Perusahaan saat memasukkan nilai).
              </p>
            </div>

            {/* Tanggal Mulai */}
            <div>
              <Input
                label="Tanggal Mulai PKL *"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            {/* Tanggal Selesai */}
            <div>
              <Input
                label="Tanggal Selesai PKL *"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>

            {/* Status Penempatan */}
            <div>
              <Select
                label="Status Penempatan *"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                required
                options={[
                  { value: "Active", label: "Aktif Melaksanakan PKL (Active)" },
                  { value: "Pending", label: "Menunggu Persetujuan (Pending)" },
                  { value: "Completed", label: "Selesai PKL (Completed)" },
                  { value: "Cancelled", label: "Dibatalkan (Cancelled)" }
                ]}
              />
            </div>

            {/* Catatan / Keterangan */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-sm font-bold text-zinc-950">Catatan / Deskripsi Tambahan</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tuliskan keterangan penempatan jika ada..."
                rows={3}
                className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-base text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition"
              />
            </div>

          </div>

          {/* Form Actions */}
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
            <Button
              type="submit"
              variant="solid"
              size="sm"
              disabled={isSubmitting}
              className="flex items-center gap-1.5 shadow-sm"
            >
              <Save size={14} />
              {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>

        </form>
      </div>

      {/* Quick Assign Role Modal */}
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
                label: `${(s.full_name as string) || ((s.user as Record<string, unknown>)?.full_name as string) || "Guru"} ${s.employee_number ? `(${s.employee_number})` : ""}`
              }))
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
            className="flex items-center gap-1.5"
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
