"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import SearchInput from "@/components/ui/SearchInput";
import { toast } from "@/lib/toast";
import { api } from "@/lib/api";
import { Student, Company } from "@/types";
import { 
  Loader2, 
  ClipboardList, 
  Download,
  RefreshCw
} from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { academicService, assessmentService } from "@/services";
import { GradeSummaryTableComponent } from "./_components/GradeSummaryTableComponent";
import { Major, ClassModel } from "@/types";

interface RecapRow {
  id: number;
  studentName: string;
  studentNumber: string;
  className: string;
  majorName: string;
  majorId: string;
  classId: string;
  companyName: string;
  schoolScore: number | null;
  companyScore: number | null;
  finalScore: number | null;
  predicate: string;
  status?: string;
}

export default function RekapNilaiPage() {
  const { hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Rekap Nilai Akhir");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasRole("Super Admin") || hasPermission("final-scores:read");

  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [majorsList, setMajorsList] = useState<Major[]>([]);
  const [isLoadingMajors, setIsLoadingMajors] = useState(true);

  const [classesRes, setClassesRes] = useState<ClassModel[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(true);

  const [compiledRecapState, setCompiledRecapState] = useState<RecapRow[]>([]);
  const [isCompiling, setIsCompiling] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;

    const fetchSummary = async () => {
      try {
        setIsCompiling(true);
        const res = await assessmentService.getGradeSummary({});
        if (isMounted) {
          const list = res.data?.data || [];
          setCompiledRecapState(list as unknown as RecapRow[]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setIsCompiling(false);
      }
    };
    fetchSummary();

    const fetchMetadata = async () => {
      try {
        setIsLoadingMajors(true);
        setIsLoadingClasses(true);
        const [majorsRes, classesResData] = await Promise.all([
          academicService.getMajors({ per_page: 100 }),
          academicService.getClasses({ per_page: 100 }),
        ]);

        if (!isMounted) return;
        setMajorsList(majorsRes.data?.data || []);
        setClassesRes(classesResData.data?.data || []);
      } finally {
        if (isMounted) {
          setIsLoadingMajors(false);
          setIsLoadingClasses(false);
        }
      }
    };
    fetchMetadata();

    return () => { isMounted = false; };
  }, [authLoading]);

  const filteredClasses = useMemo(() => {
    if (!selectedMajorId) return classesRes;
    return classesRes.filter((c: ClassModel) => {
      const majId = c.major_id || (c.major)?.id;
      return String(majId) === String(selectedMajorId);
    });
  }, [selectedMajorId, classesRes]);

  const filteredRecap = useMemo(() => {
    return compiledRecapState.filter((item: RecapRow) => {
      const matchMajor = !selectedMajorId || item.majorId === String(selectedMajorId);
      const matchClass = !selectedClassId || item.classId === String(selectedClassId);
      const text = searchTerm.toLowerCase();
      const matchSearch = !searchTerm.trim() || 
        item.studentName.toLowerCase().includes(text) ||
        item.studentNumber.toLowerCase().includes(text) ||
        item.companyName.toLowerCase().includes(text);

      return matchMajor && matchClass && matchSearch;
    });
  }, [compiledRecapState, selectedMajorId, selectedClassId, searchTerm]);

  const [isExportingFormat, setIsExportingFormat] = useState<string | null>(null);

  const handleExportAssessmentBackend = async (format: "excel" | "pdf") => {
    try {
      setIsExportingFormat(format);
      const params: Record<string, unknown> = { format };
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedClassId) params.class_id = selectedClassId;

      const response = await assessmentService.getGradeSummary(params);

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

      toast.success(`Berkas rekap nilai (${format.toUpperCase()}) berhasil diunduh.`);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr?.response?.data?.message || "Gagal mengekspor data rekap nilai.");
    } finally {
      setIsExportingFormat(null);
    }
  };

  const isLoadingData = isCompiling || isLoadingMajors || isLoadingClasses;

  return (
    <PermissionGate canAccess={canRead}>
    <div className="w-full space-y-6">
      <PageHeader
        title="Rekapitulasi Nilai Akhir PKL"
        subtitle="Penyatuan nilai industri dari pembimbing perusahaan dan nilai ujian sidang dari penguji sekolah."
        icon={ClipboardList}
        action={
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
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 bg-white border border-zinc-200 rounded-2xl p-4 shadow-xs">
        <div>
          <SearchInput
            placeholder="Cari siswa, NIS, perusahaan..."
            value={searchTerm}
            onChange={setSearchTerm}
          />
        </div>
        <div>
          <Select
            label="Filter Jurusan"
            value={selectedMajorId}
            onChange={(e) => {
              setSelectedMajorId(e.target.value);
              setSelectedClassId("");
            }}
            options={[
              { value: "", label: "Semua Jurusan" },
              ...(majorsList?.map((m: Major) => ({ value: (m.id as number).toString(), label: m.name as string })) || [])
            ]}
          />
        </div>
        <div>
          <Select
            label="Filter Kelas"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            options={[
              { value: "", label: "Semua Kelas" },
              ...filteredClasses.map((c: ClassModel) => ({ value: (c.id as number).toString(), label: c.name as string }))
            ]}
          />
        </div>
        <div className="flex items-center justify-end px-2 text-sm text-zinc-500 font-medium">
          Total: <strong className="text-zinc-900 ml-1">{filteredRecap.length} Siswa</strong>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-zinc-200 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center">NO</TableHead>
              <TableHead>SISWA</TableHead>
              <TableHead>JURUSAN & KELAS</TableHead>
              <TableHead>PERUSAHAAN MITRA</TableHead>
              <TableHead className="text-center">NILAI INDUSTRI</TableHead>
              <TableHead className="text-center">NILAI SEKOLAH</TableHead>
              <TableHead className="text-center">NILAI AKHIR</TableHead>
              <TableHead className="text-center">PREDIKAT</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoadingData ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-zinc-400">
                  <RefreshCw size={24} className="animate-spin mx-auto mb-2 opacity-50" />
                  Memuat & mengkompilasi data rekap nilai...
                </TableCell>
              </TableRow>
            ) : filteredRecap.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-zinc-400">
                  Tidak ada data rekap nilai yang sesuai filter.
                </TableCell>
              </TableRow>
            ) : (
              filteredRecap.map((row: RecapRow, index: number) => (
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
                ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
    </PermissionGate>
  );
}
