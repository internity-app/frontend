"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Toast from "@/components/ui/Toast";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import { api } from "@/lib/api";
import { 
  Loader2, 
  ClipboardList, 
  Search, 
  Download, 
  Filter, 
  User, 
  Building2, 
  BookOpen, 
  CheckCircle2, 
  FileSpreadsheet
} from "lucide-react";

export default function RekapNilaiPage() {
  const { user: currentUser, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const canRead = hasRole("Super Admin") || hasPermission("final-scores:read");
  const canCreate = hasRole("Super Admin") || hasPermission("final-scores:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("final-scores:update");
  const canDelete = hasRole("Super Admin") || hasPermission("final-scores:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // Filters state
  const [selectedMajorId, setSelectedMajorId] = useState<string>("");
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");

  // Toast Alert State
  const [toast, setToast] = useState<{ isOpen: boolean; title: string; message: string; type: "success" | "error" }>({
    isOpen: false,
    title: "",
    message: "",
    type: "success"
  });

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [majorsList, setMajorsList] = useState<any[]>([]);
  const [isLoadingMajors, setIsLoadingMajors] = useState(true);

  const [classesRes, setClassesRes] = useState<any[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(true);

  const [placementsRes, setPlacementsRes] = useState<any[]>([]);
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const [assessmentsList, setAssessmentsList] = useState<any[]>([]);
  const [isLoadingAssessments, setIsLoadingAssessments] = useState(true);

  const [gradeRules, setGradeRules] = useState<any[]>([]);
  const [isLoadingRules, setIsLoadingRules] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchAllData = async () => {
      try {
        setIsLoadingMajors(true);
        setIsLoadingClasses(true);
        setIsLoadingPlacements(true);
        setIsLoadingAssessments(true);
        setIsLoadingRules(true);

        const fetchSafe = async (url: string, params: any = {}) => {
          try {
            const res = await api.get(url, { params });
            return res.data?.data?.data || res.data?.data || res.data || [];
          } catch (err) {
            console.warn(`Fetch safe failed for ${url}:`, err);
            return [];
          }
        };

        const [majorsData, classesData, placementsData, assessmentsData, rulesData] = await Promise.all([
          fetchSafe("/v1/school/majors", { per_page: 100 }),
          fetchSafe("/v1/school/classes", { per_page: 500 }),
          fetchSafe("/v1/school/placements", { per_page: 1000 }),
          fetchSafe("/v1/school/assessments", { per_page: 2000 }),
          fetchSafe("/v1/school/grade-rules")
        ]);

        if (!isMounted) return;

        setMajorsList(majorsData);
        setClassesRes(classesData);
        setPlacementsRes(placementsData);
        setAssessmentsList(assessmentsData);
        setGradeRules(rulesData);
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) {
          setIsLoadingMajors(false);
          setIsLoadingClasses(false);
          setIsLoadingPlacements(false);
          setIsLoadingAssessments(false);
          setIsLoadingRules(false);
        }
      }
    };

    fetchAllData();
    return () => { isMounted = false; };
  }, []);

  // Auto-set and lock filters based on role
  const isWaliKelas = hasRole("Wali Kelas");
  const isKaprog = hasRole("Kaprog/Kaprodi");

  useEffect(() => {
    if (authLoading) return;

    if (isKaprog && majorsList.length > 0 && currentUser?.profile?.major_name) {
      const kaprogMajor = majorsList.find((m: any) => m.name === currentUser?.profile?.major_name);
      if (kaprogMajor) {
        setSelectedMajorId(String(kaprogMajor.id));
      }
    }

    if (isWaliKelas && classesRes.length > 0 && currentUser?.profile?.class_name) {
      const wkClass = classesRes.find((c: any) => c.name === currentUser?.profile?.class_name);
      if (wkClass) {
        setSelectedClassId(String(wkClass.id));
        if (wkClass.major?.id) {
          setSelectedMajorId(String(wkClass.major.id));
        }
      }
    }
  }, [majorsList, classesRes, currentUser, isKaprog, isWaliKelas, authLoading]);

  const classes = useMemo(() => {
    return classesRes || [];
  }, [classesRes]);

  // Filter classes based on selected major
  const filteredClasses = useMemo(() => {
    if (!selectedMajorId) return classes;
    return classes.filter((c: any) => {
      const majId = c.major_id || c.major?.id;
      return String(majId) === String(selectedMajorId);
    });
  }, [selectedMajorId, classes]);

  const placements = useMemo(() => {
    return placementsRes || [];
  }, [placementsRes]);

  const assessments = useMemo(() => {
    return assessmentsList || [];
  }, [assessmentsList]);

  // Client-side compilation of grades recap
  const compiledRecap = useMemo(() => {
    if (isLoadingPlacements || isLoadingAssessments) return [];

    return placements.map((placement: any) => {
      // Find school assessment
      const schoolAss = assessments.find(
        (a: any) => a.internship_placement_id === placement.id && a.assessment_source === "School"
      );

      // Find company assessment
      const companyAss = assessments.find(
        (a: any) => a.internship_placement_id === placement.id && a.assessment_source === "Company"
      );

      const schoolScore = schoolAss ? Number(schoolAss.total_score) : null;
      const companyScore = companyAss ? Number(companyAss.total_score) : null;

      let finalScore: number | null = null;
      let predicate = "-";

      if (schoolScore !== null && companyScore !== null) {
        finalScore = (schoolScore + companyScore) / 2;

        // Map predicate dynamically from rules
        if (gradeRules && gradeRules.length > 0) {
          const rule = gradeRules.find(
            (r: any) => finalScore! >= Number(r.min_score) && finalScore! <= Number(r.max_score)
          );
          if (rule) {
            predicate = rule.predicate;
          }
        } else {
          // Fallback static rules
          if (finalScore >= 85) predicate = "Sangat Baik";
          else if (finalScore >= 75) predicate = "Baik";
          else if (finalScore >= 60) predicate = "Cukup";
          else predicate = "Kurang";
        }
      }

      const majorId = placement.student?.class?.major_id || placement.student?.class?.major?.id || placement.student?.major_id;
      const classId = placement.student?.class_id || placement.student?.class?.id;

      return {
        id: placement.id,
        studentName: placement.student?.full_name || "Siswa",
        studentNumber: placement.student?.student_number || "-",
        className: placement.student?.class?.name || placement.student?.class_name || "-",
        majorName: placement.student?.class?.major?.name || "-",
        majorId: majorId ? String(majorId) : "",
        classId: classId ? String(classId) : "",
        companyName: placement.company?.name || "Wirausaha Mandiri",
        schoolScore,
        companyScore,
        finalScore,
        predicate,
        status: placement.status
      };
    });
  }, [placements, assessments, gradeRules, isLoadingPlacements, isLoadingAssessments]);

  // Filter compiled list based on selected dropdown values & search term
  const filteredRecap = useMemo(() => {
    return compiledRecap.filter((item: any) => {
      const matchMajor = !selectedMajorId || item.majorId === String(selectedMajorId);
      const matchClass = !selectedClassId || item.classId === String(selectedClassId);
      
      const text = searchTerm.toLowerCase();
      const matchSearch = !searchTerm.trim() || 
        item.studentName.toLowerCase().includes(text) ||
        item.studentNumber.toLowerCase().includes(text) ||
        item.companyName.toLowerCase().includes(text);

      return matchMajor && matchClass && matchSearch;
    });
  }, [compiledRecap, selectedMajorId, selectedClassId, searchTerm]);

  const [isExportingFormat, setIsExportingFormat] = useState<string | null>(null);

  const handleExportAssessmentBackend = async (format: "excel" | "pdf") => {
    try {
      setIsExportingFormat(format);
      const params: Record<string, any> = { format };
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedClassId) params.class_id = selectedClassId;

      const response = await api.get("/v1/school/reports/assessments/export", {
        params,
        responseType: "blob",
      });

      const mimeType = format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      const extension = format === "pdf" ? "pdf" : "xlsx";
      
      const blob = new Blob([response.data], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Rekap_Nilai_Akhir_${new Date().toISOString().split("T")[0]}.${extension}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setToast({
        isOpen: true,
        title: "Ekspor Berhasil",
        message: `Berkas rekap nilai (${format.toUpperCase()}) berhasil diunduh.`,
        type: "success",
      });
    } catch (err: any) {
      console.error(err);
      setToast({
        isOpen: true,
        title: "Ekspor Gagal",
        message: err?.response?.data?.message || "Gagal mengekspor data rekap nilai.",
        type: "error",
      });
    } finally {
      setIsExportingFormat(null);
    }
  };

  const isLoadingData = isLoadingPlacements || isLoadingAssessments || isLoadingMajors || isLoadingClasses;

  return (
    <div className="w-full space-y-6">
      <Toast
        isOpen={toast.isOpen}
        title={toast.title}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, isOpen: false }))}
      />
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <ClipboardList size={24} className="text-zinc-500 shrink-0" />
            Rekapitulasi Nilai Akhir PKL
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Penyatuan nilai industri dari pembimbing perusahaan dan nilai ujian sidang dari penguji sekolah.
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <Button
            variant="solid"
            size="md"
            onClick={() => handleExportAssessmentBackend("excel")}
            disabled={isLoadingData || isExportingFormat !== null}
            className="flex items-center gap-2 shadow-sm bg-emerald-700 hover:bg-emerald-600 border-none"
          >
            {isExportingFormat === "excel" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            Ekspor Excel
          </Button>
          <Button
            variant="outline"
            size="md"
            onClick={() => handleExportAssessmentBackend("pdf")}
            disabled={isLoadingData || isExportingFormat !== null}
            className="flex items-center gap-2"
          >
            {isExportingFormat === "pdf" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            Ekspor PDF
          </Button>
        </div>
      </div>

      {/* Advanced Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 bg-white border border-zinc-200 rounded-2xl p-4 shadow-xs">
        {/* Search */}
        <div>
          <SearchInput
            placeholder="Cari siswa, NIS, perusahaan..."
            value={searchTerm}
            onChange={setSearchTerm}
          />
        </div>

        {/* Filter Major */}
        <div>
          <Select
            value={selectedMajorId}
            onChange={(e) => {
              setSelectedMajorId(e.target.value);
              setSelectedClassId(""); // reset class filter on major change
            }}
            options={[
              { value: "", label: "Semua Jurusan" },
              ...(majorsList?.map((m: any) => ({ value: m.id.toString(), label: m.name })) || [])
            ]}
          />
        </div>

        {/* Filter Class */}
        <div>
          <Select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            options={[
              { value: "", label: "Semua Kelas" },
              ...filteredClasses.map((c: any) => ({ value: c.id.toString(), label: c.name }))
            ]}
          />
        </div>

        {/* Stats Summary Counter */}
        <div className="flex items-center justify-end px-2 text-sm text-zinc-500 font-medium">
          Total: <strong className="text-zinc-900 ml-1">{filteredRecap.length} Siswa</strong>
        </div>
      </div>

      {/* Recap Table */}
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
        {isLoadingData ? (
          <div className="flex flex-col items-center justify-center py-20 text-zinc-500 gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-zinc-950" />
            <span className="text-sm">Mengompilasi dan mengalkulasi nilai siswa...</span>
          </div>
        ) : filteredRecap.length === 0 ? (
          <div className="text-center py-20 text-zinc-500 text-sm md:text-base">
            Tidak ada data rekapitulasi nilai yang cocok dengan filter aktif.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-50 text-zinc-600 text-xs md:text-sm font-bold uppercase tracking-wider border-b border-zinc-100">
                  <th className="p-4 w-12">No</th>
                  <th className="p-4">Siswa (NIS)</th>
                  <th className="p-4">Kelas & Jurusan</th>
                  <th className="p-4">Tempat Magang</th>
                  <th className="p-4 text-center">Nilai Sekolah</th>
                  <th className="p-4 text-center">Nilai Industri</th>
                  <th className="p-4 text-center">Nilai Akhir</th>
                  <th className="p-4 text-center">Predikat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm md:text-base text-zinc-700">
                {filteredRecap.map((row: any, index: number) => (
                  <tr key={row.id} className="hover:bg-zinc-50/50 transition">
                    <td className="p-4 font-semibold text-zinc-400">{index + 1}</td>
                    <td className="p-4">
                      <p className="font-bold text-zinc-950">{row.studentName}</p>
                      <p className="text-xs md:text-sm text-zinc-500">{row.studentNumber}</p>
                    </td>
                    <td className="p-4">
                      <p className="font-medium text-zinc-900">{row.className}</p>
                      <p className="text-xs md:text-sm text-zinc-500">{row.majorName}</p>
                    </td>
                    <td className="p-4 text-zinc-900 font-medium">
                      {row.companyName}
                    </td>
                    <td className="p-4 text-center font-bold text-zinc-900">
                      {row.schoolScore !== null ? row.schoolScore.toFixed(2) : <span className="text-zinc-300 font-normal">-</span>}
                    </td>
                    <td className="p-4 text-center font-bold text-zinc-900">
                      {row.companyScore !== null ? row.companyScore.toFixed(2) : <span className="text-zinc-300 font-normal">-</span>}
                    </td>
                    <td className="p-4 text-center font-extrabold text-zinc-950">
                      {row.finalScore !== null ? (
                        <span className="bg-zinc-100 px-2.5 py-1 rounded-lg border border-zinc-200">
                          {row.finalScore.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-zinc-300 font-normal">-</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {row.finalScore !== null ? (
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          row.predicate === "Sangat Baik" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                          row.predicate === "Baik" ? "bg-blue-50 text-blue-700 border border-blue-200" :
                          "bg-zinc-50 text-zinc-700 border border-zinc-200"
                        }`}>
                          {row.predicate}
                        </span>
                      ) : (
                        <span className="text-zinc-400 font-semibold">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
