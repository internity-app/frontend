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
import Select from "@/components/ui/Select";
import Toast from "@/components/ui/Toast";
import SearchInput from "@/components/ui/SearchInput";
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

export default function ValidateWeeklyPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [schoolStatus, setSchoolStatus] = useState("");
  const [companyStatus, setCompanyStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Modal States
  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "success" as "success" | "info" | "error" });
  const [selectedApproval, setSelectedApproval] = useState<any>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Persetujuan Jurnal Mingguan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Roles & Permissions check
  const isSchoolUser = hasRole("Pembimbing Sekolah") || hasRole("Wali Kelas") || hasRole("Kaprog/Kaprodi") || hasRole("Hubin") || hasRole("Kepala Sekolah") || hasRole("Super Admin");
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("weekly-approvals:read") || hasRole("Pembimbing Sekolah") || hasRole("Wali Kelas") || hasRole("Kaprog/Kaprodi") || hasRole("Hubin") || hasRole("Kepala Sekolah") || hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  const canValidate = isSuperAdmin || hasPermission("weekly-approvals:update") || hasPermission("weekly-approvals:create") || hasRole("Pembimbing Sekolah") || hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  const hasReadPermission = canRead;

  useEffect(() => {
    if (!authLoading && !hasReadPermission) {
      router.push("/dashboard");
    }
  }, [authLoading, hasReadPermission, router]);

  // Resolve company ID
  const userCompanyId = user?.profile?.company_id || (user as any)?.companySupervisor?.company_id || null;

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [allMajors, setAllMajors] = useState<any[]>([]);
  const [allClasses, setAllClasses] = useState<any[]>([]);
  
  const [schoolPlacements, setSchoolPlacements] = useState<any[]>([]);
  const [companyPlacements, setCompanyPlacements] = useState<any[]>([]);
  const [isPlacementsLoading, setIsPlacementsLoading] = useState(true);

  const [approvalsData, setApprovalsData] = useState<any>({
    data: [],
    meta: { current_page: 1, last_page: 1, total: 0, per_page: 10 }
  });
  const [isApprovalsLoading, setIsApprovalsLoading] = useState(true);

  // 1. Fetch metadata and placements
  useEffect(() => {
    if (authLoading || !hasReadPermission) return;
    let isMounted = true;
    
    const fetchStaticAndPlacements = async () => {
      try {
        setIsPlacementsLoading(true);
        const [majorsRes, classesRes] = await Promise.all([
          api.get("/v1/school/majors", { params: { per_page: 10 } }),
          api.get("/v1/school/classes", { params: { per_page: 10 } })
        ]);

        if (!isMounted) return;
        setAllMajors(majorsRes.data?.data?.data || majorsRes.data?.data || []);
        const classList = classesRes.data?.data?.data || classesRes.data?.data || [];
        setAllClasses(classList);

        if (isCompanyUser) {
          if (userCompanyId) {
            const res = await api.get("/v1/company/allocations", {
              params: { status: "Active", per_page: 10, company_id: userCompanyId }
            });
            if (isMounted) setCompanyPlacements(res.data?.data || res.data || []);
          }
        } else {
          const res = await api.get("/v1/school/placements", {
            params: { status: "Active", per_page: 10 }
          });
          if (isMounted) setSchoolPlacements(res.data?.data || res.data || []);
        }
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
  }, [authLoading, hasReadPermission, isCompanyUser, userCompanyId]);

  // Auto-set and lock filters based on role
  const isWaliKelas = hasRole("Wali Kelas");
  const isKaprog = hasRole("Kaprog/Kaprodi");

  useEffect(() => {
    if (authLoading) return;

    if (isKaprog && allMajors.length > 0 && user?.profile?.major_name) {
      const kaprogMajor = allMajors.find((m: any) => m.name === user?.profile?.major_name);
      if (kaprogMajor) {
        setSelectedMajorId(String(kaprogMajor.id));
      }
    }

    if (isWaliKelas && allClasses.length > 0 && user?.profile?.class_name) {
      const wkClass = allClasses.find((c: any) => c.name === user?.profile?.class_name);
      if (wkClass) {
        setSelectedClassId(String(wkClass.id));
        if (wkClass.major?.id) {
          setSelectedMajorId(String(wkClass.major.id));
        }
      }
    }
  }, [allMajors, allClasses, user, isKaprog, isWaliKelas, authLoading]);

  // 2. Fetch weekly approvals
  const fetchWeeklyApprovals = async () => {
    if (authLoading || !hasReadPermission) return;
    try {
      setIsApprovalsLoading(true);
      const params: any = {
        page: currentPage,
        per_page: 10
      };
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (schoolStatus) params.school_status = schoolStatus;
      if (companyStatus) params.company_status = companyStatus;
      if (isCompanyUser && userCompanyId) {
        params.company_id = userCompanyId;
      }

      const res = await api.get("/v1/student/weekly-approvals", { params });
      
      const responseData = res.data?.data || res.data || {};
      const data = responseData.data || [];
      const meta = responseData.meta || { current_page: 1, last_page: 1, total: 0, per_page: 10 };
      setApprovalsData({ data, meta });
    } catch (err) {
      console.error(err);
    } finally {
      setIsApprovalsLoading(false);
    }
  };

  useEffect(() => {
    fetchWeeklyApprovals();
  }, [currentPage, selectedClassId, selectedMajorId, schoolStatus, companyStatus, userCompanyId, authLoading, hasReadPermission, isCompanyUser]);

  // Filter classes based on selected major
  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: any) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  const activePlacements = useMemo(() => {
    return isCompanyUser ? companyPlacements : schoolPlacements;
  }, [isCompanyUser, companyPlacements, schoolPlacements]);

  const rawApprovals = approvalsData.data;
  const pagination = approvalsData.meta;

  // Enrich approvals with placement details & filter by student name locally
  const enrichedApprovals = useMemo(() => {
    return rawApprovals.map((app: any) => {
      const placement = activePlacements.find((p: any) => p.id === app.internship_placement_id);
      return {
        ...app,
        placement
      };
    }).filter((app: any) => {
      // If student search is provided, filter client side
      if (debouncedSearch.trim() && app.placement) {
        const studentName = app.placement.student?.user?.full_name || "";
        const studentNis = app.placement.student?.student_number || app.placement.student?.nis || "";
        return (
          studentName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
          studentNis.toLowerCase().includes(debouncedSearch.toLowerCase())
        );
      }
      return true;
    });
  }, [rawApprovals, activePlacements, debouncedSearch]);

  // Scoped views for role safety net
  const finalApprovals = useMemo(() => {
    let list = enrichedApprovals;

    // 1. Kaprog scope: only own major name
    if (hasRole("Kaprog/Kaprodi") && user?.profile?.major_name) {
      list = list.filter((app: any) => app.placement?.student?.class?.major?.name === user?.profile?.major_name);
    }
    
    // 2. Pembimbing Sekolah (Guru) scope: only my assigned students
    if (hasRole("Pembimbing Sekolah") && user?.profile?.id) {
      const teacherId = user.profile.id;
      list = list.filter((app: any) => app.placement?.school_supervisor_id === teacherId || app.placement?.school_supervisor?.id === teacherId);
    }

    // 3. Pembimbing Perusahaan scope: only my branches if any
    if (hasRole("Pembimbing Perusahaan") && (user as any)?.companySupervisor?.id) {
      // Pembimbing Perusahaan typically sees placements they manage
      const supervisorId = (user as any).companySupervisor.id;
      list = list.filter((app: any) => app.placement?.company_supervisor_id === supervisorId || app.placement?.company_contact_id === supervisorId);
    }

    return list;
  }, [enrichedApprovals, user, hasRole]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedClassId, selectedMajorId, schoolStatus, companyStatus, debouncedSearch]);

  // Calculate week date ranges
  const getWeekDateRange = (placement: any, weekNumber: number) => {
    if (!placement || !placement.start_date) return { text: "-", start: "", end: "" };
    
    const start = new Date(placement.start_date);
    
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

  const handleOpenDetail = (app: any) => {
    setSelectedApproval(app);
    setIsDetailModalOpen(true);
  };

  const handleOpenVerify = (app: any) => {
    setSelectedApproval(app);
    setIsVerifyModalOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Approved":
      case "approved":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-sm font-bold text-emerald-700 uppercase tracking-wide">
            <CheckCircle2 size={12} className="text-emerald-600" /> Disetujui
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-sm font-bold text-blue-700 uppercase tracking-wide">
            <Clock size={12} className="text-blue-500 animate-pulse" /> Pending
          </span>
        );
    }
  };

  
  const companyId = user?.company_id || user?.profile?.company_id || (user as any)?.companySupervisor?.company_id;

  if (!authLoading && isCompanyUser && !companyId) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4">
        <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-amber-800">Akun Belum Tertaut Perusahaan</h3>
          <p className="text-sm text-amber-700 leading-relaxed">
            Akun Anda tidak terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi pihak Hubin Sekolah untuk mendaftarkan instansi Anda dan menautkan akun Anda ke mitra industri terkait.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={4000}
      />
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <ClipboardCheck size={24} className="text-zinc-500 shrink-0" />
            Persetujuan Jurnal Mingguan Siswa
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Evaluasi dan berikan persetujuan ganda (sekolah & industri) beserta paraf digital terhadap laporan mingguan prakerin siswa.
          </p>
        </div>
      </div>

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
          <select
            value={selectedMajorId}
            onChange={(e) => {
              setSelectedMajorId(e.target.value);
              setSelectedClassId("");
            }}
            disabled={hasRole("Kaprog/Kaprodi")}
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 cursor-pointer disabled:bg-zinc-50 disabled:text-zinc-400 disabled:cursor-not-allowed font-semibold"
          >
            <option value="">Semua Jurusan</option>
            {allMajors.map((m: any) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>

        {/* Rombel Kelas */}
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-zinc-700 block">Kelas</label>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 cursor-pointer font-semibold"
          >
            <option value="">Semua Kelas</option>
            {filteredClassesList.map((c: any) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* School Status */}
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-zinc-700 block">Validasi Sekolah</label>
          <select
            value={schoolStatus}
            onChange={(e) => setSchoolStatus(e.target.value)}
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 cursor-pointer font-semibold"
          >
            <option value="">Semua</option>
            <option value="pending">Pending</option>
            <option value="approved">Disetujui</option>
          </select>
        </div>

        {/* Company Status */}
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-zinc-700 block">Validasi Industri</label>
          <select
            value={companyStatus}
            onChange={(e) => setCompanyStatus(e.target.value)}
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 cursor-pointer font-semibold"
          >
            <option value="">Semua</option>
            <option value="pending">Pending</option>
            <option value="approved">Disetujui</option>
          </select>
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
                finalApprovals.map((app: any, index: number) => {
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
                            {app.placement?.companyBranch?.name || "Pusat"}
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
                          <button
                            onClick={() => handleOpenDetail(app)}
                            className="px-2.5 py-1.5 rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 hover:text-zinc-900 transition cursor-pointer font-bold text-sm flex items-center gap-1"
                            title="Lihat Detail Jurnal & Absensi Mingguan"
                          >
                            <Eye size={14} />
                            <span>Detail</span>
                          </button>
                          
                          {canValidate && (
                            <button
                              onClick={() => handleOpenVerify(app)}
                              className="px-3 py-1.5 rounded border border-zinc-950 bg-zinc-950 text-white hover:bg-zinc-800 transition cursor-pointer font-bold text-sm flex items-center gap-1"
                            >
                              <PenTool size={14} />
                              <span>Validasi</span>
                            </button>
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
        showToast={showToast}
      />
      
      <WeeklyVerifyModal
        isOpen={isVerifyModalOpen}
        onClose={() => setIsVerifyModalOpen(false)}
        selectedApproval={selectedApproval}
        getWeekDateRange={getWeekDateRange}
        isCompanyUser={isCompanyUser}
        onSuccess={fetchWeeklyApprovals}
        showToast={showToast}
      />

    </div>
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


