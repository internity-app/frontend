"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Toast from "@/components/ui/Toast";
import Modal from "@/components/ui/Modal";
import { 
  MapPin, 
  Save, 
  X, 
  Info,
  RefreshCw,
  PlusCircle,
  CheckCircle2
} from "lucide-react";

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
  const [rolesList, setRolesList] = useState<any[]>([]);

  // Guard access
  useEffect(() => {
    if (!authLoading && !canUpdate) {
      router.push("/dashboard");
    }
  }, [authLoading, canUpdate, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Penempatan Siswa > Edit Penempatan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch placement detail & load dropdown options
  const [placementDetail, setPlacementDetail] = useState<any>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const [allPeriods, setAllPeriods] = useState<any[]>([]);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [allCompanies, setAllCompanies] = useState<any[]>([]);
  const [allSupervisors, setAllSupervisors] = useState<any[]>([]);
  const [allTemplates, setAllTemplates] = useState<any[]>([]);
  const [classesList, setClassesList] = useState<any[]>([]);
  const [allMajors, setAllMajors] = useState<any[]>([]);
  const [allPlacements, setAllPlacements] = useState<any[]>([]);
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
          classesRes,
          majorsRes,
          placementsRes,
          usersRes
        ] = await Promise.all([
          api.get(`/v1/school/placements/${id}`),
          api.get("/v1/school/internship-periods", { params: { per_page: 100 } }),
          api.get("/v1/school/students", { params: { per_page: 1000 } }),
          api.get("/v1/school/companies", { params: { per_page: 1000 } }),
          api.get("/v1/school/supervisors", { params: { per_page: 1000 } }),
          api.get("/v1/school/assessment-templates", { params: { per_page: 1000 } }),
          api.get("/v1/school/classes", { params: { per_page: 1000 } }),
          api.get("/v1/school/majors", { params: { per_page: 100 } }),
          api.get("/v1/school/placements", { params: { per_page: 1000 } }),
          api.get("/v1/system/users", { params: { per_page: 1000 } })
        ]);

        if (!isMounted) return;

        const detail = detailRes.data?.data || detailRes.data || null;
        if (!detail) throw new Error("Penempatan tidak ditemukan.");

        setPlacementDetail(detail);
        setAllPeriods(periodsRes.data?.data || []);
        setAllStudents(studentsRes.data?.data || []);
        setAllCompanies(companiesRes.data?.data || []);
        
        const usersData = usersRes.data?.data?.data || usersRes.data?.data || [];
        const mappedSupervisors = (supervisorsRes.data?.data?.data || supervisorsRes.data?.data || []).map((s: any) => {
          const u = usersData.find((user: any) => user.id === s.user_id);
          return { ...s, roles: u?.roles || [] };
        });
        setAllSupervisors(mappedSupervisors);
        setAllTemplates(templatesRes.data?.data || []);
        setClassesList(classesRes.data?.data?.data || classesRes.data?.data || []);
        setAllMajors(majorsRes.data?.data?.data || majorsRes.data?.data || []);
        setAllPlacements(placementsRes.data?.data?.data || placementsRes.data?.data || []);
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
      api.get("/v1/system/roles").then((res) => {
        setRolesList(res.data?.data || res.data || []);
      }).catch(err => console.error(err));
    }
  }, [isAssignRoleModalOpen, rolesList.length]);

  const filteredStudents = allStudents;
  const filteredTemplates = allTemplates;

  // Populate data when query completes
  useEffect(() => {
    if (placementDetail) {
      const matchFromList = allPlacements.find((p: any) => p.id === id);
      const studentVal = placementDetail.student?.id || matchFromList?.student?.id || placementDetail.student_id;
      const periodVal = placementDetail.internship_period?.id || matchFromList?.internship_period?.id || placementDetail.internship_period_id;
      const companyVal = placementDetail.company?.id || matchFromList?.company?.id || placementDetail.company_id;
      const supervisorVal = placementDetail.school_supervisor?.id || matchFromList?.school_supervisor?.id || placementDetail.school_supervisor_id;
      const templateVal = placementDetail.school_assessment_template?.id || matchFromList?.school_assessment_template?.id || placementDetail.school_assessment_template_id || placementDetail.assessment_template_id;

      setStudentId(studentVal ? String(studentVal) : "");
      setPeriodId(periodVal ? String(periodVal) : "");
      setPlacementType(placementDetail.placement_type || matchFromList?.placement_type || "Industry");
      setCompanyId(companyVal ? String(companyVal) : "");
      setSchoolSupervisorId(supervisorVal ? String(supervisorVal) : "");
      setAssessmentTemplateId(templateVal ? String(templateVal) : "");
      setStartDate(placementDetail.start_date || matchFromList?.start_date || "");
      setEndDate(placementDetail.end_date || matchFromList?.end_date || "");
      setStatus(placementDetail.status || matchFromList?.status || "Pending");
      setNotes(placementDetail.notes || matchFromList?.notes || "");
    }
  }, [placementDetail, allPlacements, id]);

  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "error" as "success" | "info" | "error" });

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "error") => {
    setToast({ open: true, title, msg, type });
  };

  const isSubmittingRef = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (!studentId) {
      showToast("Validasi Gagal", "Siswa wajib dipilih.", "info");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (!periodId) {
      showToast("Validasi Gagal", "Periode PKL wajib dipilih.", "info");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (placementType === "Industry" && !companyId) {
      showToast("Validasi Gagal", "Perusahaan Mitra wajib dipilih untuk tipe penempatan Industri.", "info");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (!schoolSupervisorId) {
      showToast("Validasi Gagal", "Guru Pembimbing Sekolah wajib dipilih.", "info");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (!assessmentTemplateId) {
      showToast("Validasi Gagal", "Template Penilaian wajib dipilih.", "info");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (!startDate || !endDate) {
      showToast("Validasi Gagal", "Tanggal Mulai dan Tanggal Selesai wajib ditentukan.", "info");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    try {
      const payload: any = {
        student_id: parseInt(studentId),
        internship_period_id: parseInt(periodId),
        placement_type: placementType,
        school_supervisor_id: parseInt(schoolSupervisorId),
        school_assessment_template_id: parseInt(assessmentTemplateId),
        assessment_template_id: parseInt(assessmentTemplateId),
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

      await api.put(`/v1/school/placements/${id}`, payload);

      sessionStorage.setItem("alert_message_success", "Plotting penempatan siswa berhasil diperbarui!");
      router.push("/dashboard/placements");
    } catch (err: any) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
                  console.error("Failed to update placement:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat memperbarui data penempatan.");
      showToast("Gagal Update", errorText, "error");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleAssignRole = async () => {
    if (!selectedUserToAssign) return;
    
    const psRole = rolesList.find(r => r.name === "Pembimbing Sekolah");
    if (!psRole) {
      showToast("Error", "Role Pembimbing Sekolah tidak ditemukan di sistem.", "error");
      return;
    }

    const targetSupervisor = allSupervisors.find(s => s.id.toString() === selectedUserToAssign);
    if (!targetSupervisor?.user_id) {
      showToast("Error", "ID Pengguna tidak valid.", "error");
      return;
    }

    setIsAssigningRole(true);
    try {
      const existingRoles = targetSupervisor.roles || [];
      const roleIdsToKeep = rolesList
        .filter(r => existingRoles.includes(r.name))
        .map(r => r.id);
      
      const payload: any = {
        role_ids: [...roleIdsToKeep, psRole.id]
      };
      
      if (targetSupervisor.employee_number) {
        payload.nip = targetSupervisor.employee_number;
      }

      await api.put(`/v1/system/users/${targetSupervisor.user_id}`, payload);
      showToast("Berhasil", "Role Pembimbing Sekolah berhasil ditambahkan kepada pengguna.", "success");
      
      setSchoolSupervisorId(targetSupervisor.id.toString());
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");
      
      api.get("/v1/system/users", { params: { per_page: 1000 } }).then(usersRes => {
        const usersData = usersRes.data?.data?.data || usersRes.data?.data || [];
        setAllSupervisors(prev => prev.map(s => {
          const u = usersData.find((user: any) => user.id === s.user_id);
          return { ...s, roles: u?.roles || [] };
        }));
      });
    } catch (err: any) {
      console.error(err);
      showToast("Gagal", "Terjadi kesalahan saat menugaskan role.", "error");
    } finally {
      setIsAssigningRole(false);
    }
  };

  const eligibleSupervisors = allSupervisors.filter(s => s.roles?.includes("Pembimbing Sekolah"));
  const ineligibleSupervisors = allSupervisors.filter(s => !s.roles?.includes("Pembimbing Sekolah"));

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
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />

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
                  ...filteredStudents.map((s: any) => ({
                    value: s.id.toString(),
                    label: s.full_name || s.user?.full_name || "Siswa"
                  }))
                ]}
              />
              {studentId && allPlacements.some((p: any) => String(p.student?.id) === studentId && p.id !== id && ["Active", "Pending"].includes(p.status)) && (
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
                  ...allPeriods.map((p: any) => ({
                    value: p.id.toString(),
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
                    ...allCompanies.map((c: any) => {
                      const activeCount = allPlacements.filter(
                        (p: any) => p.company?.id === c.id && ["Active", "Pending", "Completed"].includes(p.status)
                      ).length;
                      const quotaRemaining = Math.max(0, (c.student_quota || 0) - activeCount);
                      return {
                        value: c.id.toString(),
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
              <select
                value={schoolSupervisorId}
                onChange={(e) => setSchoolSupervisorId(e.target.value)}
                required
                className="w-full rounded-md border text-zinc-600 border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-500 transition cursor-pointer"
              >
                <option value="">-- Pilih Guru Pembimbing --</option>
                {eligibleSupervisors.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name || s.user?.full_name || s.employee_number || "Guru"}
                  </option>
                ))}
              </select>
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
                  ...filteredTemplates.map((t: any) => ({
                    value: t.id.toString(),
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
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-sm font-bold text-zinc-950">Catatan / Deskripsi Tambahan</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tuliskan keterangan plotting jika diperlukan..."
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
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Pilih Guru</label>
            <select
              value={selectedUserToAssign}
              onChange={(e) => setSelectedUserToAssign(e.target.value)}
              className="w-full rounded-md border text-zinc-600 border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-500 transition cursor-pointer"
            >
              <option value="">-- Pilih Guru --</option>
              {ineligibleSupervisors.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.full_name || s.user?.full_name || s.employee_number || "Guru"}
                </option>
              ))}
            </select>
            {ineligibleSupervisors.length === 0 && (
              <p className="text-xs text-amber-600 mt-1">Semua guru sudah memiliki role Pembimbing Sekolah.</p>
            )}
          </div>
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
  );
}
