"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useQueryClient } from "@tanstack/react-query";
import { useAllInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { useSupervisorsQuery, useAllClassesQuery, useAllMajorsQuery } from "@/hooks/queries/useClassQueries";
import { 
  usePlacementDetailQuery,
  useAllStudentsQuery, 
  useAllCompaniesQuery, 
  useAllAssessmentTemplatesQuery,
  usePlacementsQuery
} from "@/hooks/queries/usePlacementQueries";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AlertModal from "@/components/ui/AlertModal";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { 
  MapPin, 
  Save, 
  X, 
  Info,
  RefreshCw
} from "lucide-react";

export default function EditPlacementPage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();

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

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {}
  });

  // Guard access
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("placements:update");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Penempatan Siswa > Edit Penempatan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch placement detail
  const { data: placementDetail, isLoading: isDetailLoading, isError } = usePlacementDetailQuery(id, !authLoading && !!id);

  // Load Dropdown Options
  const { data: allPeriods = [] } = useAllInternshipPeriodsQuery(!authLoading);
  const { data: allStudents = [] } = useAllStudentsQuery(!authLoading);
  const { data: allCompanies = [] } = useAllCompaniesQuery(!authLoading);
  const { data: placementsResult } = usePlacementsQuery(1, 1000, "", "", "", "", "", !authLoading);
  const allPlacements = placementsResult?.data || [];
  const { data: allSupervisors = [] } = useSupervisorsQuery(!authLoading);
  const { data: allTemplates = [] } = useAllAssessmentTemplatesQuery(!authLoading);
  const { data: classesResult = { data: [] } } = useAllClassesQuery(!authLoading);
  const { data: allMajors = [] } = useAllMajorsQuery(!authLoading);

  const classesList = classesResult.data || classesResult || [];

  // Filter students & templates based on role (Kaprog / Wali Kelas)
  const isKaprog = hasRole("Kaprog/Kaprodi");
  const isWaliKelas = hasRole("Wali Kelas");
  const managedMajor = allMajors.find((m: any) => m.name === user?.profile?.major_name);

  let filteredStudents = allStudents;
  let filteredTemplates = allTemplates;

  // We should also allow the currently edited student to be present even if they are somehow not in the filtered list
  const currentStudentIdStr = placementDetail?.student?.id ? String(placementDetail.student.id) : "";

  if (isKaprog && managedMajor) {
    const managedClassIds = classesList.filter((c: any) => c.major?.id === managedMajor.id).map((c: any) => c.id);
    filteredStudents = allStudents.filter((s: any) => managedClassIds.includes(s.class?.id) || String(s.id) === currentStudentIdStr);
    filteredTemplates = allTemplates.filter((t: any) => t.major?.id === managedMajor.id);
  } else if (isWaliKelas && user?.profile?.class_name) {
    filteredStudents = allStudents.filter((s: any) => s.class?.name === user?.profile?.class_name || String(s.id) === currentStudentIdStr);
    const myClass = classesList.find((c: any) => c.name === user?.profile?.class_name);
    if (myClass && myClass.major?.id) {
      filteredTemplates = allTemplates.filter((t: any) => t.major?.id === myClass.major.id);
    }
  }

  // Populate data when query completes
  useEffect(() => {
    if (placementDetail) {
      setStudentId(placementDetail.student?.id ? String(placementDetail.student.id) : "");
      setPeriodId(placementDetail.internship_period?.id ? String(placementDetail.internship_period.id) : "");
      setPlacementType(placementDetail.placement_type || "Industry");
      setCompanyId(placementDetail.company?.id ? String(placementDetail.company.id) : "");
      setSchoolSupervisorId(placementDetail.school_supervisor?.id ? String(placementDetail.school_supervisor.id) : "");
      setAssessmentTemplateId(placementDetail.school_assessment_template?.id ? String(placementDetail.school_assessment_template.id) : (placementDetail.school_assessment_template_id ? String(placementDetail.school_assessment_template_id) : ""));
      setStartDate(placementDetail.start_date || "");
      setEndDate(placementDetail.end_date || "");
      setStatus(placementDetail.status || "Pending");
      setNotes(placementDetail.notes || "");
    }
  }, [placementDetail]);

  const showAlert = (title: string, message: string, type: "error" | "warning" = "error") => {
    setAlertConfig({
      isOpen: true,
      title,
      message,
      type,
      onConfirm: closeAlert
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!studentId) {
      showAlert("Validasi Gagal", "Siswa wajib dipilih.");
      return;
    }

    if (!periodId) {
      showAlert("Validasi Gagal", "Periode PKL wajib dipilih.");
      return;
    }

    if (placementType === "Industry" && !companyId) {
      showAlert("Validasi Gagal", "Perusahaan Mitra wajib dipilih untuk tipe penempatan Industri.");
      return;
    }

    if (!schoolSupervisorId) {
      showAlert("Validasi Gagal", "Guru Pembimbing Sekolah wajib dipilih.");
      return;
    }

    if (!assessmentTemplateId) {
      showAlert("Validasi Gagal", "Template Penilaian wajib dipilih.");
      return;
    }

    if (!startDate || !endDate) {
      showAlert("Validasi Gagal", "Tanggal Mulai dan Tanggal Selesai wajib ditentukan.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: any = {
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

      await api.put(`/v1/school/placements/${id}`, payload);

      sessionStorage.setItem("alert_message_success", "Plotting penempatan siswa berhasil diperbarui!");
      queryClient.invalidateQueries({ queryKey: ["placements"] });
      queryClient.invalidateQueries({ queryKey: ["placementDetail", id] });
      
      router.push("/dashboard/placements");
    } catch (err: any) {
      console.error("Failed to update placement:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat memperbarui data penempatan.");
      showAlert("Gagal Menyimpan", errorText);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isDetailLoading) {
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
      
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={closeAlert}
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

    </div>
  );
}
