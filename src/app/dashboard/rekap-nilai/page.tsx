"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Toast from "@/components/ui/Toast";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import MissingRelationAlert from "@/components/ui/MissingRelationAlert";
import Badge from "@/components/ui/Badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import SearchInput from "@/components/ui/SearchInput";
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
  FileSpreadsheet,
  ShieldAlert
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
          fetchSafe("/v1/school/majors", { per_page: 10 }),
          fetchSafe("/v1/school/classes", { per_page: 10 }),
          fetchSafe("/v1/school/placements", { per_page: 10 }),
          fetchSafe("/v1/school/assessments", { per_page: 10 }),
          // Hanya fetch grade rules jika punya akses agar tidak 403
          (hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi") || hasRole("Admin Sekolah") || hasPermission("assessment-templates:read"))
            ? fetchSafe("/v1/school/grade-rules")
            : Promise.resolve([])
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

  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan") || hasRole("Admin Pembimbing Perusahaan");
  const companyId = currentUser?.company_id || currentUser?.profile?.company_id || (currentUser as any)?.companySupervisor?.company_id;

  const isSchoolSupervisor = hasRole("Pembimbing Sekolah");
  const supervisorId = currentUser?.profile?.school_supervisor_id || (currentUser as any)?.schoolSupervisor?.id;

  const classId = currentUser?.profile?.class_id || (currentUser as any)?.teacherClass?.id;
  const majorId = currentUser?.profile?.major_id || (currentUser as any)?.headOfMajor?.id;

  if (!authLoading && isCompanyUser && !companyId) return <MissingRelationAlert type="company" />;
  if (!authLoading && isSchoolSupervisor && !supervisorId) return <MissingRelationAlert type="supervisor" />;
  if (!authLoading && isWaliKelas && !classId) return <MissingRelationAlert type="class" />;
  if (!authLoading && isKaprog && !majorId) return <MissingRelationAlert type="major" />;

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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">No</TableHead>
                  <TableHead>Siswa (NIS)</TableHead>
                  <TableHead>Kelas & Jurusan</TableHead>
                  <TableHead>Tempat Magang</TableHead>
                  <TableHead className="text-center">Nilai Sekolah</TableHead>
                  <TableHead className="text-center">Nilai Industri</TableHead>
                  <TableHead className="text-center">Nilai Akhir</TableHead>
                  <TableHead className="text-center">Predikat</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecap.map((row: any, index: number) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-semibold text-zinc-400">{index + 1}</TableCell>
                    <TableCell>
                      <p className="font-bold text-zinc-950">{row.studentName}</p>
                      <p className="text-xs md:text-sm text-zinc-500">{row.studentNumber}</p>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-zinc-900">{row.className}</p>
                      <p className="text-xs md:text-sm text-zinc-500">{row.majorName}</p>
                    </TableCell>
                    <TableCell className="text-zinc-900 font-medium">
                      {row.companyName}
                    </TableCell>
                    <TableCell className="text-center font-bold text-zinc-900">
                      {row.schoolScore !== null ? row.schoolScore.toFixed(2) : <span className="text-zinc-300 font-normal">-</span>}
                    </TableCell>
                    <TableCell className="text-center font-bold text-zinc-900">
                      {row.companyScore !== null ? row.companyScore.toFixed(2) : <span className="text-zinc-300 font-normal">-</span>}
                    </TableCell>
                    <TableCell className="text-center font-extrabold text-zinc-950">
                      {row.finalScore !== null ? (
                        <span className="bg-zinc-100 px-2.5 py-1 rounded-lg border border-zinc-200">
                          {row.finalScore.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-zinc-300 font-normal">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {row.finalScore !== null ? (
                        row.predicate === "Sangat Baik" ? (
                          <Badge variant="success">{row.predicate}</Badge>
                        ) : row.predicate === "Baik" ? (
                          <Badge variant="neutral">{row.predicate}</Badge>
                        ) : (
                          <Badge variant="warning">{row.predicate}</Badge>
                        )
                      ) : (
                        <span className="text-zinc-300 font-normal">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
