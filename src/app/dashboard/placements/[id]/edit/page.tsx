"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Modal from "@/components/ui/Modal";
import { toast } from "@/lib/toast";
import { InternshipPlacement, Student, InternshipPeriod, Company, Role, AssessmentTemplate } from "@/types";
import { 
  MapPin, 
  Save, 
  X, 
  Info,
  RefreshCw,
  PlusCircle,
  CheckCircle2
} from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { placementService, academicService, companyService, assessmentService, userService } from "@/services";

export default function EditPlacementPage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();

  const id = params?.id ? parseInt(params.id as string) : 0;

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Fields
  const [studentId, setStudentId] = useState("");
  const [periodId, setPeriodId] = useState("");
  const [placementType, setPlacementType] = useState("Industry");
  const [companyId, setCompanyId] = useState("");
  const [schoolSupervisorId, setSchoolSupervisorId] = useState("");
  const [assessmentTemplateId, setAssessmentTemplateId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("Pending");
  const [notes, setNotes] = useState("");

  const canRead = hasRole("Super Admin") || hasPermission("placements:read");
  const canCreate = hasRole("Super Admin") || hasPermission("placements:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("placements:update");
  const canDelete = hasRole("Super Admin") || hasPermission("placements:delete");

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
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [allCompanies, setAllCompanies] = useState<Company[]>([]);
  const [allSupervisors, setAllSupervisors] = useState<Record<string, unknown>[]>([]);
  const [allTemplates, setAllTemplates] = useState<AssessmentTemplate[]>([]);
  const [allPlacements, setAllPlacements] = useState<InternshipPlacement[]>([]);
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
          studentsRes,
          companiesRes,
          supervisorsRes,
          templatesRes,
          placementsRes,
          usersRes
        ] = await Promise.all([
          placementService.getPlacements({ id }),
          academicService.getInternshipPeriods({ per_page: 100 }),
          academicService.getStudents({ per_page: 1000 }),
          companyService.getCompanies({ per_page: 1000 }),
          academicService.getSupervisors({ per_page: 1000 }),
          assessmentService.getSchoolTemplates({ per_page: 1000 }),
          placementService.getPlacements({ per_page: 1000 }),
          userService.getUsers({ per_page: 1000 })
        ]);

        if (!isMounted) return;

        const detail = (detailRes.data?.data || [])[0] || detailRes.data || null;
        if (!detail) throw new Error("Penempatan tidak ditemukan.");

        setPlacementDetail(detail as any);
        setAllPeriods(periodsRes.data?.data || []);
        setAllStudents(studentsRes.data?.data || []);
        setAllCompanies(companiesRes.data?.data || []);
        
        const usersData = (usersRes.data?.data || usersRes.data || []) as any[];
        const rawSupervisors = (supervisorsRes.data?.data || []).map((s: any) => {
          const u = usersData.find((user: any) => user.id === s.user_id || user.id === s.id);
          const roles = u?.roles || s.roles || s.user?.roles || [];
          const roleNames = Array.isArray(roles) ? roles.map((r: any) => typeof r === "string" ? r : r?.name) : [];
          return {
            ...s,
            user: s.user || u,
            roles: roleNames
          };
        });
        setAllSupervisors(rawSupervisors as any);
        setAllTemplates(templatesRes.data?.data || []);
        setAllPlacements(placementsRes.data?.data || []);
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

  // Fetch roles list when quick assign modal is opened
  useEffect(() => {
    if (isAssignRoleModalOpen && rolesList.length === 0) {
      userService.getRoles().then((res) => {
        setRolesList(res.data?.data || res.data || []);
      }).catch(err => console.error(err));
    }
  }, [isAssignRoleModalOpen, rolesList.length]);

  const filteredStudents = allStudents;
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
      const matchFromList = allPlacements.find((p: InternshipPlacement) => p.id === id);
      const studentVal = placementDetail.student?.id || matchFromList?.student?.id || (placementDetail as unknown as Record<string, unknown>).student_id;
      const periodVal = placementDetail.internship_period?.id || matchFromList?.internship_period?.id || (placementDetail as unknown as Record<string, unknown>).internship_period_id;
      const companyVal = placementDetail.company?.id || matchFromList?.company?.id || (placementDetail as unknown as Record<string, unknown>).company_id;
      const supervisorVal = placementDetail.school_supervisor?.id || matchFromList?.school_supervisor?.id || (placementDetail as unknown as Record<string, unknown>).school_supervisor_id;
      const templateVal = placementDetail.school_assessment_template?.id || matchFromList?.school_assessment_template?.id || (placementDetail as unknown as Record<string, unknown>).school_assessment_template_id;

      setStudentId(studentVal ? String(studentVal) : "");
      setPeriodId(periodVal ? String(periodVal) : "");
      setPlacementType(placementDetail.placement_type || matchFromList?.placement_type || "Industry");
      setCompanyId(companyVal ? String(companyVal) : "");
      setSchoolSupervisorId(supervisorVal ? String(supervisorVal) : "");
      setAssessmentTemplateId(templateVal ? String(templateVal) : "");
      setStartDate(placementDetail.start_date || (matchFromList?.start_date ?? ""));
      setEndDate(placementDetail.end_date || (matchFromList?.end_date ?? ""));
      setStatus(placementDetail.status || matchFromList?.status || "Pending");
      setNotes(placementDetail.notes || (matchFromList?.notes ?? ""));
    }
  }, [placementDetail, allPlacements, id]);

  const isSubmittingRef = useRef(false);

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
        school_supervisor_id: parseInt(schoolSupervisorId),
        school_assessment_template_id: parseInt(assessmentTemplateId),
        start_date: startDate,
        end_date: endDate,
        status: status,
        notes: notes.trim() || null
      };

      if (placementType === "Industry") {
        payload.company_id = parseInt(companyId);
      } else {
        payload.company_id = null;
      }

      await placementService.updatePlacement(String(id), payload);

      sessionStorage.setItem("alert_message_success", "Plotting penempatan siswa berhasil diperbarui!");
      router.push("/dashboard/placements");
    } catch (err: unknown) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      console.error("Failed to update placement:", err);
      const axiosErr = err as { response?: { data?: { message?: string, errors?: Record<string, string[]> } } };
      const validationErrors = axiosErr.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (axiosErr.response?.data?.message || "Terjadi kesalahan saat memperbarui data penempatan.");
      toast.error(errorText);
      isSubmittingRef.current = false;
      setIsSubmitting(false);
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

      await userService.updateUser(targetSupervisor.user_id as any, payload);
      toast.success("Role Pembimbing Sekolah berhasil ditambahkan kepada pengguna.");
      
      // Mutate local object so main dropdown immediately re-renders with the newly assigned role
      const rolesArr = (targetSupervisor.roles as unknown[]) || [];
      targetSupervisor.roles = [
        ...rolesArr,
        { id: psRole.id, name: psRole.name },
        "Pembimbing Sekolah",
        "Guru Pembimbing"
      ];

      setSchoolSupervisorId(String(targetSupervisor.id));
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");
      
      userService.getUsers({ per_page: 1000 }).then(usersRes => {
        const usersData = usersRes.data?.data || [];
        setAllSupervisors(prev => prev.map(s => {
          const u = usersData.find((user: any) => user.id === s.user_id);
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

  const isSchoolSupervisor = (rName: string) => {
    const str = rName.toLowerCase();
    return (str.includes("sekolah") || str.includes("guru")) && str.includes("pembimbing") && !str.includes("perusahaan") && !str.includes("dudi");
  };



  if (authLoading || isDetailLoading || isLoadingMetadata) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  if (isError || !placementDetail) {
    return (
      <div className="p-8 text-center text-zinc-500">
        <p className="font-semibold text-lg">Gagal Memuat Detail Penempatan</p>
        <p className="text-sm mt-1">Data tidak ditemukan atau Anda tidak memiliki akses.</p>
        <Button variant="solid" size="sm" onClick={() => router.push("/dashboard/placements")} className="mt-4">
          Kembali ke Penempatan
        </Button>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      
      <SubpageHeader
        title={`Sunting Plot Penempatan: ${placementDetail.student?.full_name || "Siswa"}`}
        subtitle="Ubah detail pemetaan siswa ke perusahaan mitra (DUDI) induk beserta guru pembimbing."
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
            
            {/* Pilihan Siswa */}
            <div className="space-y-1.5">
              <Select
                label="Siswa PKL *"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                required
                options={[
                  { value: "", label: "Pilih Siswa" },
                  ...filteredStudents.map((s) => ({
                    value: String(s.id),
                    label: s.full_name || ((s.user as unknown as Record<string, unknown>)?.full_name as string) || "Siswa"
                  }))
                ]}
              />
              {studentId && allPlacements.some((p: InternshipPlacement) => String(p.student?.id) === studentId && p.id !== id && ["Active", "Pending"].includes(p.status)) && (
                <p className="text-xs text-amber-600 font-semibold leading-relaxed">
                  ⚠️ Siswa ini sudah memiliki penempatan aktif/pending lainnya. Penggandaan hanya diperbolehkan untuk PKL Paralel (DKV/Paralel) di cabang industri yang berbeda.
                </p>
              )}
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
                  ...allPeriods.map((p) => ({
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

            {/* Pilihan Perusahaan (Hanya tampil jika tipe Industri) */}
            {placementType === "Industry" ? (
              <div>
                <Select
                  label="Perusahaan Mitra (DUDI) *"
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  required
                  options={[
                    { value: "", label: "Pilih Perusahaan Mitra" },
                    ...allCompanies.map((c) => {
                      const activeCount = allPlacements.filter(
                        (p: InternshipPlacement) => p.company?.id === c.id && ["Active", "Pending", "Completed"].includes(p.status)
                      ).length;
                      const quotaRemaining = Math.max(0, (c.student_quota || 0) - activeCount);
                      return {
                        value: String(c.id),
                        label: `${c.name} (Kuota: ${quotaRemaining} Tersisa)`
                      };
                    })
                  ]}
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
              <Select
                value={schoolSupervisorId}
                onChange={(e) => setSchoolSupervisorId(e.target.value)}
                required
                options={[
                  { value: "", label: "-- Pilih Guru Pembimbing --" },
                  ...eligibleSupervisors.map((s: Record<string, unknown>) => ({
                    value: String(s.id),
                    label: (s.full_name as string) || ((s.user as Record<string, unknown>)?.full_name as string) || (s.employee_number as string) || "Guru"
                  }))
                ]}
              />
              <p className="text-xs text-zinc-500 mt-1.5">
                Hanya menampilkan guru yang memiliki role Pembimbing Sekolah.
              </p>
            </div>

            {/* Template Penilaian Sidang Sekolah */}
            <div className="space-y-1.5">
              <Select
                label="Template Penilaian Sidang (Sekolah) *"
                value={assessmentTemplateId}
                onChange={(e) => setAssessmentTemplateId(e.target.value)}
                required
                options={[
                  { value: "", label: "Pilih Template Penilaian Sidang" },
                  ...filteredTemplates.map((t: AssessmentTemplate) => ({
                    value: String(t.id),
                    label: t.name
                  }))
                ]}
              />
              <p className="text-[11px] text-zinc-500">
                Template ujian sidang sekolah. Kriteria aspek industri dipilih langsung oleh Pembimbing Perusahaan saat memberikan nilai.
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
                  { value: "Draft", label: "Draft" },
                  { value: "Pending", label: "Menunggu Persetujuan (Pending)" },
                  { value: "Active", label: "Aktif (Active)" },
                  { value: "Completed", label: "Selesai (Completed)" },
                  { value: "Cancelled", label: "Dibatalkan (Cancelled)" },
                  { value: "Dropped", label: "Dibatalkan / Dropped" }
                ]}
              />
            </div>

            {/* Catatan / Keterangan */}
            <div className="sm:col-span-2">
              <Textarea
                label="Catatan Tambahan (Opsional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tuliskan keterangan plotting jika diperlukan..."
                rows={3}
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
                label: (s.full_name as string) || ((s.user as Record<string, unknown>)?.full_name as string) || (s.employee_number as string) || "Guru"
              }))
            ]}
          />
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
