"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { 
  ClipboardList, 
  RefreshCw,
  Info,
  Download,
  Loader2,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Major, ClassModel, Company, PaginatedMeta } from "@/types";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks";
import { toast } from "@/lib/toast";
import Button from "@/components/ui/Button";
import { TablePagination, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import PermissionGate from "@/components/auth/PermissionGate";
import { attendanceService, academicService, companyService } from "@/services";
import { handleAsyncExport } from "@/lib/export";

export default function AttendanceReportPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  // Filter States
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  
  // Pagination State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();
  
  const canRead = hasPermission("rekap-attendances:read");
  const canExport = hasPermission("rekap-attendances:export");

  useEffect(() => {
    setHeaderTitle("Rekap Kehadiran Siswa PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [allMajors, setAllMajors] = useState<Major[]>([]);
  const [allClasses, setAllClasses] = useState<ClassModel[]>([]);
  const [allCompanies, setAllCompanies] = useState<Company[]>([]);

  const [reportResult, setReportResult] = useState<{ data: Record<string, unknown>[]; meta: PaginatedMeta }>({ 
    data: [], 
    meta: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 } 
  });
  const [isReportLoading, setIsReportLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  // 1. Fetch static dropdown dependencies
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;

    const fetchDependencies = async () => {
      try {
        const [majorsRes, classesRes, companiesRes] = await Promise.all([
          academicService.getMajors({ per_page: DEFAULT_PAGE_SIZE }).catch(() => ({ data: { data: [] } })),
          academicService.getClasses({ per_page: DEFAULT_PAGE_SIZE }).catch(() => ({ data: { data: [] } })),
          companyService.getCompanies({ per_page: DEFAULT_PAGE_SIZE }).catch(() => ({ data: { data: [] } }))
        ]);

        if (isMounted) {
          setAllMajors(majorsRes.data?.data || []);
          setAllClasses(classesRes.data?.data || []);
          setAllCompanies(companiesRes.data?.data || []);
        }
      } catch (err) {
        console.error("Gagal memuat dependen filter:", err);
      }
    };

    fetchDependencies();
    return () => { isMounted = false; };
  }, [authLoading]);

  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: ClassModel) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  const fetchAttendanceReport = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsReportLoading(true);
      const params: Record<string, unknown> = {
        page,
        per_page: perPage
      };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedCompanyId) params.company_id = selectedCompanyId;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await attendanceService.getAttendanceReport(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setReportResult({ data: fetchedData, meta });
      setPaginationMeta(meta);
    } catch (err: unknown) {
      console.error("Gagal mengambil laporan kehadiran:", err);
    } finally {
      setIsReportLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendanceReport();
  }, [startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, debouncedSearch, page, perPage, authLoading, canRead]);

  const handleExport = async (format: "excel" | "pdf") => {
    if (isExporting || !canExport) return;
    setIsExporting(true);
    try {
      const params: Record<string, unknown> = { format };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedCompanyId) params.company_id = selectedCompanyId;

      await handleAsyncExport({
        triggerExport: () => attendanceService.exportAttendanceReport(params),
        successMessage: `Berkas rekapitulasi kehadiran (${format.toUpperCase()}) berhasil diunduh.`
      });
    } catch (err: unknown) {
      console.error("Export Gagal:", err);
    } finally {
      setIsExporting(false);
    }
  };

  const reports = reportResult.data;
  const pagination = reportResult.meta;

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full pb-12">
        <PageHeader
          title="Rekap Kehadiran Siswa PKL"
          subtitle="Ringkasan rekapitulasi data kehadiran, izin, sakit, dan alfa siswa PKL secara terpusat."
          icon={ClipboardList}
          action={
            canExport && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => handleExport("excel")}
                  disabled={isExporting}
                >
                  {isExporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
                  Ekspor Excel
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleExport("pdf")}
                  disabled={isExporting}
                >
                  {isExporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
                  Ekspor PDF
                </Button>
              </div>
            )
          }
        />

        {/* Filter Card */}
        <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <SearchInput
              placeholder="Cari NIS / Nama siswa..."
              value={search}
              onChange={setSearch}
            />

            <Select
              value={selectedMajorId}
              onChange={(e) => {
                setSelectedMajorId(e.target.value);
                setSelectedClassId(""); // reset class
              }}
              options={[
                { value: "", label: "Semua Jurusan" },
                ...allMajors.map((m) => ({ value: String(m.id), label: m.name })),
              ]}
            />

            <Select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              options={[
                { value: "", label: "Semua Kelas" },
                ...filteredClassesList.map((c) => ({ value: String(c.id), label: c.name })),
              ]}
            />

            <Select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              options={[
                { value: "", label: "Semua Perusahaan" },
                ...allCompanies.map((comp) => ({ value: String(comp.id), label: comp.name })),
              ]}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-zinc-100">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Tanggal Mulai</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Tanggal Selesai</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div className="flex items-end">
              <Button
                variant="ghost"
                className="w-full text-zinc-600"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setSelectedMajorId("");
                  setSelectedClassId("");
                  setSelectedCompanyId("");
                  setSearch("");
                  setPage(1);
                }}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Reset Filter
              </Button>
            </div>
          </div>
        </div>

        {/* Report Table */}
        <div className="bg-white border border-zinc-200 rounded-lg shadow-xs overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead>Siswa</TableHead>
                <TableHead>Kelas & Jurusan</TableHead>
                <TableHead>Perusahaan / Industri</TableHead>
                <TableHead className="text-center">Hadir</TableHead>
                <TableHead className="text-center">Izin</TableHead>
                <TableHead className="text-center">Sakit</TableHead>
                <TableHead className="text-center">Alpha</TableHead>
                <TableHead className="text-center">Persentase</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isReportLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary mb-2" />
                    <p className="text-sm text-zinc-500">Memuat rekapitulasi kehadiran...</p>
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12">
                    <Info className="h-8 w-8 mx-auto text-zinc-400 mb-2" />
                    <p className="font-semibold text-zinc-700">Tidak ada data rekapitulasi</p>
                    <p className="text-xs text-zinc-500">Coba ubah kriteria pencarian atau filter tanggal Anda.</p>
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((row: Record<string, unknown>, idx: number) => {
                  const student = row.student as Record<string, unknown> | undefined;
                  const company = row.company as Record<string, unknown> | undefined;
                  const major = row.major as Record<string, unknown> | undefined;
                  const studentClass = row.class as Record<string, unknown> | undefined;

                  const presentCount = Number(row.hadir || row.present_count || 0);
                  const permitCount = Number(row.izin || row.permit_count || 0);
                  const sickCount = Number(row.sakit || row.sick_count || 0);
                  const alphaCount = Number(row.alfa || row.alpha_count || 0);

                  const totalDays = presentCount + permitCount + sickCount + alphaCount;
                  const percentage = totalDays > 0 ? Math.round((presentCount / totalDays) * 100) : 0;

                  return (
                    <TableRow key={String(row.id || idx)}>
                      <TableCell className="text-center font-medium text-zinc-500">
                        {(page - 1) * perPage + idx + 1}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-zinc-900">{String(student?.full_name || row.student_name || "Siswa")}</p>
                          <p className="text-xs text-zinc-500">NIS: {String(student?.student_number || row.nis || "-")}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm text-zinc-800 font-medium">{String(studentClass?.name || row.class_name || "-")}</p>
                          <p className="text-xs text-zinc-500">{String(major?.name || row.major_name || "-")}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-zinc-800">{String(company?.name || row.company_name || "-")}</p>
                      </TableCell>
                      <TableCell className="text-center font-semibold text-emerald-600">
                        {presentCount}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-blue-600">
                        {permitCount}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-amber-600">
                        {sickCount}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-red-600">
                        {alphaCount}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={percentage >= 80 ? "success" : percentage >= 60 ? "warning" : "danger"}>
                          {percentage}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {/* Table Pagination */}
          {reports.length > 0 && (
            <TablePagination
              current_page={page}
              last_page={pagination.last_page || 1}
              per_page={perPage}
              total={pagination.total || reports.length}
              dataCount={reports.length}
              onPageChange={setPage}
              onPerPageChange={setPerPage}
            />
          )}
        </div>
      </div>
    </PermissionGate>
  );
}
