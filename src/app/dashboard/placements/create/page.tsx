"use client";

import React, { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Toast from "@/components/ui/Toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { 
  MapPin, 
  Save, 
  X, 
  Info
} from "lucide-react";

export default function CreatePlacementPage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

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

  // Guard access
  useEffect(() => {
    if (!authLoading && !canCreate) {
      router.push("/dashboard");
    }
  }, [authLoading, canCreate, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Penempatan Siswa > Tambah Penempatan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Load Dropdown Options
  const [allPeriods, setAllPeriods] = useState<any[]>([]);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [allCompanies, setAllCompanies] = useState<any[]>([]);
  const [allPlacements, setAllPlacements] = useState<any[]>([]);
  const [allSupervisors, setAllSupervisors] = useState<any[]>([]);
  const [allTemplates, setAllTemplates] = useState<any[]>([]);
  const [classesList, setClassesList] = useState<any[]>([]);
  const [allMajors, setAllMajors] = useState<any[]>([]);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchMetadata = async () => {
      try {
        setIsLoadingMetadata(true);
        const [
          periodsRes,
          studentsRes,
          companiesRes,
          placementsRes,
          supervisorsRes,
          templatesRes,
          classesRes,
          majorsRes
        ] = await Promise.all([
          api.get("/v1/school/internship-periods", { params: { per_page: 100 } }),
          api.get("/v1/school/students", { params: { per_page: 1000 } }),
          api.get("/v1/school/companies", { params: { per_page: 1000 } }),
          api.get("/v1/school/placements", { params: { per_page: 1000 } }),
          api.get("/v1/school/supervisors", { params: { per_page: 200 } }),
          api.get("/v1/school/assessment-templates", { params: { per_page: 1000 } }),
          api.get("/v1/school/classes", { params: { per_page: 1000 } }),
          api.get("/v1/school/majors", { params: { per_page: 100 } })
        ]);

        if (!isMounted) return;

        setAllPeriods(periodsRes.data?.data || []);
        setAllStudents(studentsRes.data?.data || []);
        setAllCompanies(companiesRes.data?.data || []);
        setAllPlacements(placementsRes.data?.data || []);
        setAllSupervisors(supervisorsRes.data?.data?.data || supervisorsRes.data?.data || []);
        setAllTemplates(templatesRes.data?.data || []);
        setClassesList(classesRes.data?.data?.data || classesRes.data?.data || []);
        setAllMajors(majorsRes.data?.data?.data || majorsRes.data?.data || []);
      } catch (err) {
        console.error("Gagal memuat dropdown penempatan:", err);
      } finally {
        if (isMounted) {
          setIsLoadingMetadata(false);
        }
      }
    };

    fetchMetadata();
    return () => { isMounted = false; };
  }, [authLoading]);

  // Filter students & templates based on role (Kaprog / Wali Kelas)
  const isKaprog = hasRole("Kaprog/Kaprodi");
  const isWaliKelas = hasRole("Wali Kelas");
  const managedMajor = allMajors.find((m: any) => m.name === user?.profile?.major_name);

  let filteredStudents = allStudents;
  let filteredTemplates = allTemplates;

  if (isKaprog && managedMajor) {
    const managedClassIds = classesList.filter((c: any) => c.major?.id === managedMajor.id).map((c: any) => c.id);
    filteredStudents = allStudents.filter((s: any) => managedClassIds.includes(s.class?.id));
    filteredTemplates = allTemplates.filter((t: any) => t.major?.id === managedMajor.id);
  } else if (isWaliKelas && user?.profile?.class_name) {
    filteredStudents = allStudents.filter((s: any) => s.class?.name === user?.profile?.class_name);
    const myClass = classesList.find((c: any) => c.name === user?.profile?.class_name);
    if (myClass && myClass.major?.id) {
      filteredTemplates = allTemplates.filter((t: any) => t.major?.id === myClass.major.id);
    }
  }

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
      }

      await api.post("/v1/school/placements", payload);

      sessionStorage.setItem("alert_message_success", "Plotting penempatan siswa berhasil diinisialisasi!");
      router.push("/dashboard/placements");
    } catch (err: any) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
                  console.error("Failed to create placement:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat memproses penempatan.");
      showToast("Gagal Plotting", errorText, "error");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (authLoading || isLoadingMetadata) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <MapPin size={28} className="text-zinc-400 animate-spin" />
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
        title="Plot Penempatan PKL Siswa"
        subtitle="Petakan siswa ke perusahaan mitra (DUDI) induk beserta guru pembimbing dan rancangan penilaian."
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
              {studentId && allPlacements.some((p: any) => String(p.student?.id) === studentId && ["Active", "Pending"].includes(p.status)) && (
                <p className="text-xs text-amber-600 font-semibold leading-relaxed">
                  ⚠️ Siswa ini sudah memiliki penempatan aktif/pending. Penggandaan hanya diperbolehkan untuk PKL Paralel (DKV/Paralel) di cabang industri yang berbeda.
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
              <Select
                label="Guru Pembimbing Sekolah *"
                value={schoolSupervisorId}
                onChange={(e) => setSchoolSupervisorId(e.target.value)}
                required
                options={[
                  { value: "", label: "Pilih Guru Pembimbing" },
                  ...allSupervisors.map((s: any) => ({
                    value: s.id.toString(),
                    label: s.full_name || s.user?.full_name || s.employee_number || "Guru"
                  }))
                ]}
              />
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
                label="Status Awal Penempatan *"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                required
                options={[
                  { value: "Pending", label: "Menunggu Persetujuan (Pending)" },
                  { value: "Draft", label: "Draft Internal (Draft)" }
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
              {isSubmitting ? "Menyimpan..." : "Simpan Penempatan"}
            </Button>
          </div>

        </form>
      </div>

    </div>
  );
}
