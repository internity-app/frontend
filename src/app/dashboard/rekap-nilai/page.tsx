"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import Toast from "@/components/ui/Toast";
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
  const { user: currentUser } = useAuth();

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

  // Export recap as CSV file (fully supporting Excel UTF-8 BOM)
  const handleExportCSV = () => {
    if (filteredRecap.length === 0) {
      setToast({
        isOpen: true,
        title: "Ekspor Gagal",
        message: "Tidak ada data untuk diekspor.",
        type: "error"
      });
      return;
    }

    let csvContent = "\uFEFF"; // UTF-8 BOM
    csvContent += "No,Nama Siswa,NIS,Kelas,Jurusan,Tempat Magang,Nilai Sekolah (Sidang),Nilai Industri (PM),Nilai Akhir,Predikat,Status Penempatan\n";

    filteredRecap.forEach((row: any, index: number) => {
      csvContent += `${index + 1},"${row.studentName}","${row.studentNumber}","${row.className}","${row.majorName}","${row.companyName}",${row.schoolScore !== null ? row.schoolScore.toFixed(2) : "-"},${row.companyScore !== null ? row.companyScore.toFixed(2) : "-"},${row.finalScore !== null ? row.finalScore.toFixed(2) : "-"},"${row.predicate}","${row.status}"\n`;
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Rekap_Nilai_PKL_${new Date().getFullYear()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setToast({
      isOpen: true,
      title: "Ekspor Berhasil",
      message: "Berkas rekap nilai PKL berhasil diunduh dalam format CSV.",
      type: "success"
    });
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
            Kompilasi nilai akhir rapor PKL yang menggabungkan nilai dari pembimbing sekolah dan instruktur industri.
          </p>
        </div>

        {/* Export Button */}
        <button
          onClick={handleExportCSV}
          disabled={isLoadingData || filteredRecap.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white px-5 py-2.5 text-sm md:text-base font-bold transition shadow-sm cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <FileSpreadsheet size={18} />
          Ekspor CSV / Excel
        </button>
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
