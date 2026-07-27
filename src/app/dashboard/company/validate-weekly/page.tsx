"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";

import { WeeklyDetailModal } from "./_components/WeeklyDetailModal";
import { WeeklyVerifyModal } from "./_components/WeeklyVerifyModal";

// Import UI components
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import { toast } from "@/lib/toast";
import { PaginatedMeta, Major, ClassModel, InternshipPlacement, WeeklyApproval } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell, 
  TablePagination 
} from "@/components/ui/Table";

// Import Lucide Icons
import { ClipboardCheck, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Calendar,
  Search,
  Filter,
  User,
  Info,
  RefreshCw,
  Eye,
  X,
  FileText,
  ShieldCheck,
  PenTool,
  Check,
  AlertTriangle,
  ChevronRight,
  MapPin, ShieldAlert } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { ValidateWeeklyTableComponent } from "./_components/ValidateWeeklyTableComponent";
import { journalService, academicService, placementService } from "@/services";
import { usePagination, useModalState } from "@/hooks";

export default function ValidateWeeklyPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Filters State using custom usePagination hook
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [schoolStatus, setSchoolStatus] = useState("");
  const [companyStatus, setCompanyStatus] = useState("");
  const { currentPage, perPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination();

  // Modal States using custom useModalState hook
  const { isOpen: isDetailModalOpen, setIsOpen: setIsDetailModalOpen, selectedData: selectedApproval, setSelectedData: setSelectedApproval } = useModalState<WeeklyApproval>();
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Persetujuan Jurnal Mingguan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Permissions check
  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("weekly-approvals:read");
  const canValidate = isSuperAdmin || hasPermission("weekly-approvals:update");
  const hasReadPermission = canRead;

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [allMajors, setAllMajors] = useState<Major[]>([]);
  const [allClasses, setAllClasses] = useState<ClassModel[]>([]);
  
  const [companyPlacements, setCompanyPlacements] = useState<InternshipPlacement[]>([]);
  const [isPlacementsLoading, setIsPlacementsLoading] = useState(true);

  const [approvalsData, setApprovalsData] = useState<{ data: WeeklyApproval[], meta: PaginatedMeta }>({
    data: [],
    meta: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 }
  });
  const [isApprovalsLoading, setIsApprovalsLoading] = useState(true);

  // 1. Fetch metadata and placements
  useEffect(() => {
    if (authLoading || !hasReadPermission) return;
    let isMounted = true;
    
    const fetchStaticAndPlacements = async () => {
      try {
        setIsPlacementsLoading(true);
        const [majorsRes, classesRes, placementsRes] = await Promise.all([
          academicService.getMajors({ per_page: DEFAULT_PAGE_SIZE }),
          academicService.getClasses({ per_page: DEFAULT_PAGE_SIZE }),
          placementService.getAllocations({ status: "Active", per_page: DEFAULT_PAGE_SIZE })
        ]);

        if (!isMounted) return;
        setAllMajors(majorsRes.data?.data || []);
        setAllClasses(classesRes.data?.data || []);
        setCompanyPlacements(placementsRes.data?.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) {
          setIsPlacementsLoading(false);
        }
      }
    };

    fetchStaticAndPlacements();
    return () => { isMounted = false; };
  }, [authLoading, hasReadPermission]);


  // 2. Fetch weekly approvals
  const fetchWeeklyApprovals = async () => {
    if (authLoading || !hasReadPermission) return;
    try {
      setIsApprovalsLoading(true);
      const params: Record<string, unknown> = {
        page: currentPage,
        per_page: 10
      };
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (schoolStatus) params.school_status = schoolStatus;
      if (companyStatus) params.company_status = companyStatus;

      const res = await journalService.getWeeklyValidationList(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: currentPage, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setApprovalsData({ data: fetchedData, meta });
      setPaginationMeta(meta);
    } catch (err) {
      console.error(err);
    } finally {
      setIsApprovalsLoading(false);
    }
  };

  useEffect(() => {
    fetchWeeklyApprovals();
  }, [currentPage, selectedClassId, selectedMajorId, schoolStatus, companyStatus, authLoading, hasReadPermission]);

  // Filter classes based on selected major
  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: ClassModel) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  const activePlacements = companyPlacements;

  const rawApprovals = approvalsData.data;
  const pagination = approvalsData.meta;

  // Enrich approvals with placement details & filter by student name locally
  const enrichedApprovals = useMemo(() => {
    return rawApprovals.map((app: WeeklyApproval) => {
      const placement = activePlacements.find((p: InternshipPlacement) => p.id === app.internship_placement_id);
      return {
        ...app,
        placement
      };
    }).filter((app: WeeklyApproval) => {
      // If student search is provided, filter client side
      const placement = app.placement as InternshipPlacement | undefined;
      if (debouncedSearch.trim() && placement) {
        const studentName = placement.student?.user?.full_name ?? "";
        const studentNis = placement.student?.student_number ?? placement.student?.nis ?? "";
        return (
          studentName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
          studentNis.toLowerCase().includes(debouncedSearch.toLowerCase())
        );
      }
      return true;
    });
  }, [rawApprovals, activePlacements, debouncedSearch]);

  const finalApprovals = enrichedApprovals;

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedClassId, selectedMajorId, schoolStatus, companyStatus, debouncedSearch]);

  // Calculate week date ranges
  const getWeekDateRange = (placement: InternshipPlacement | undefined, weekNumber: number) => {
    const startDate = placement?.start_date ?? "";
    if (!placement || !startDate) return { text: "-", start: "", end: "" };
    
    const start = new Date(startDate);
    
    // start date of the week: start_date + (weekNumber - 1) * 7 days
    const weekStart = new Date(start.getTime() + (weekNumber - 1) * 7 * 24 * 60 * 60 * 1000);
    // end date of the week: weekStart + 6 days
    const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000);
    
    const formatDate = (d: Date) => d.toISOString().split("T")[0];
    const formatDateIndo = (d: Date) => {
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
    };
    
    return {
      text: `${formatDateIndo(weekStart)} s/d ${formatDateIndo(weekEnd)}`,
      start: formatDate(weekStart),
      end: formatDate(weekEnd)
    };
  };

  const handleOpenDetail = (app: WeeklyApproval) => {
    setSelectedApproval(app);
    setIsDetailModalOpen(true);
  };

  const handleOpenVerify = (app: WeeklyApproval) => {
    setSelectedApproval(app);
    setIsVerifyModalOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Approved":
      case "approved":
        return (
        <Badge variant="success"><CheckCircle2 size={12} /> Disetujui</Badge>
        );
      default:
        return (
        <Badge variant="neutral"><Clock size={12} /> Pending</Badge>
        );
    }
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      
      <PageHeader
        title="Persetujuan Jurnal Mingguan Siswa"
        subtitle="Evaluasi dan berikan persetujuan ganda (sekolah & industri) beserta paraf digital terhadap laporan mingguan prakerin siswa."
        icon={ClipboardCheck}
      />

      {/* Filters Panel */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
        
        {/* Search Student */}
        <div className="md:col-span-1 space-y-1.5">
          <label className="text-sm font-semibold text-zinc-700 block">Cari Siswa</label>
          <SearchInput
            placeholder="Cari nama/NIS..."
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>

        {/* Competensi Keahlian */}
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-zinc-700 block">Jurusan</label>
          <Select
            value={selectedMajorId}
            onChange={(e) => {
              setSelectedMajorId(e.target.value);
              setSelectedClassId("");
            }}
            options={[
              { value: "", label: "Semua Jurusan" },
              ...allMajors.map((m: Major) => ({ value: m.id.toString(), label: m.name }))
            ]}
          />
        </div>

        {/* Rombel Kelas */}
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-zinc-700 block">Kelas</label>
          <Select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            options={[
              { value: "", label: "Semua Kelas" },
              ...filteredClassesList.map((c: ClassModel) => ({ value: c.id.toString(), label: c.name }))
            ]}
          />
        </div>

        {/* School Status */}
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-zinc-700 block">Validasi Sekolah</label>
          <Select
            value={schoolStatus}
            onChange={(e) => setSchoolStatus(e.target.value)}
            options={[
              { value: "", label: "Semua" },
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Disetujui" }
            ]}
          />
        </div>

        {/* Company Status */}
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-zinc-700 block">Validasi Industri</label>
          <Select
            value={companyStatus}
            onChange={(e) => setCompanyStatus(e.target.value)}
            options={[
              { value: "", label: "Semua" },
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Disetujui" }
            ]}
          />
        </div>

      </div>

      {/* Approvals Table */}
      <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
        {(isApprovalsLoading || isPlacementsLoading) && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          </div>
        )}

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead>Siswa & Kelas</TableHead>
                <TableHead>Instansi / Perusahaan</TableHead>
                <TableHead>Minggu Ke</TableHead>
                <TableHead>Rentang Tanggal</TableHead>
                <TableHead>Persetujuan Sekolah</TableHead>
                <TableHead>Persetujuan Industri</TableHead>
                <TableHead className="text-right w-24">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {enrichedApprovals.length === 0 && !isApprovalsLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-20 text-center text-zinc-400 italic text-sm md:text-base font-semibold">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Tidak ada laporan persetujuan mingguan yang cocok.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                finalApprovals.map((app: WeeklyApproval, index: number) => {
                  const dateRange = getWeekDateRange(app.placement, app.week_number);
                  const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;
                  
                  return (
                    <TableRow key={app.id}>
                      <TableCell className="text-center font-mono font-medium text-zinc-400 text-sm md:text-base">
                        {rowNumber}
                      </TableCell>
                      <TableCell>
                        <div className="min-w-0">
                          <span className="font-bold text-zinc-950 block truncate max-w-48 text-sm md:text-base">
                            {app.placement?.student?.user?.full_name || "Siswa"}
                          </span>
                          <span className="text-xs md:text-sm text-zinc-400 block font-mono">
                            NIS: {app.placement?.student?.student_number || app.placement?.student?.nis || "-"} | {app.placement?.student?.class?.name || "-"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="min-w-0">
                          <span className="font-bold text-zinc-800 block truncate text-sm md:text-base">
                            {app.placement?.company?.name || "-"}
                          </span>
                          <span className="text-xs md:text-sm text-zinc-400 block truncate">
                            {app.placement?.company_branch?.name || "Pusat"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="font-bold text-zinc-900 text-sm md:text-base text-center">
                        {app.week_number}
                      </TableCell>
                      <TableCell className="text-zinc-700 font-medium text-sm md:text-base">
                        {dateRange.text}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(app.school_status)}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(app.company_status)}
                      </TableCell>
                      <TableCell className="text-right w-24">
                        <div className="flex justify-end items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenDetail(app)}
                            title="Lihat Detail Jurnal & Absensi Mingguan"
                          >
                            <Eye size={14} />
                            <span>Detail</span>
                          </Button>
                          
                          {canValidate && (
                            <Button
                              variant="solid"
                              size="sm"
                              onClick={() => handleOpenVerify(app)}
                            >
                              <PenTool size={14} />
                              <span>Validasi</span>
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {pagination.last_page > 1 && (
          <TablePagination
            current_page={pagination.current_page}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page}
            dataCount={enrichedApprovals.length}
            onPageChange={setCurrentPage}
            isLoading={isApprovalsLoading}
          />
        )}
      </div>

            <WeeklyDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        selectedApproval={selectedApproval}
        getWeekDateRange={getWeekDateRange}
        getStatusBadge={getStatusBadge}
        canValidate={canValidate}
        handleOpenVerify={handleOpenVerify}
      />
      
      <WeeklyVerifyModal
        isOpen={isVerifyModalOpen}
        onClose={() => setIsVerifyModalOpen(false)}
        selectedApproval={selectedApproval}
        getWeekDateRange={getWeekDateRange}
        onSuccess={fetchWeeklyApprovals}
      />

    </div>
    </PermissionGate>
  );
}
interface Building2IconProps extends React.ComponentProps<'svg'> {
  size?: number;
}
function Building2({ size = 16, className, ...props }: Building2IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18" />
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
      <path d="M10 6h4" />
      <path d="M10 10h4" />
      <path d="M10 14h4" />
      <path d="M10 18h4" />
    </svg>
  );
}


