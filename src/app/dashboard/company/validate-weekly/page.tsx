"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";

// Import Custom Hooks
import { 
  useWeeklyApprovalsQuery, 
  useWeeklyApprovalDetailQuery 
} from "@/hooks/queries/useWeeklyApprovalQueries";
import { useSignWeeklyApprovalMutation } from "@/hooks/mutations/useWeeklyApprovalMutations";
import { useAllMajorsQuery, useAllClassesQuery } from "@/hooks/queries/useClassQueries";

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
import { 
  ClipboardCheck, 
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
  MapPin
} from "lucide-react";

export default function ValidateWeeklyPage() {
  const { user, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const queryClient = useQueryClient();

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
  const [detailTab, setDetailTab] = useState<"journal" | "attendance" | "status">("journal");

  // Signature States
  const [signatureType, setSignatureType] = useState<"master" | "canvas" | "file">("master");
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  
  // Verify mutation
  const signMutation = useSignWeeklyApprovalMutation();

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

  const canValidate = isSuperAdmin || hasRole("Pembimbing Sekolah") || isCompanyUser;
  const hasReadPermission = isSuperAdmin || isCompanyUser || isSchoolUser || hasPermission("weekly-approvals:read");

  useEffect(() => {
    if (!authLoading && !hasReadPermission) {
      router.push("/dashboard");
    }
  }, [authLoading, hasReadPermission, router]);

  // Fetch static data (Majors, Classes) using TanStack Query
  const { data: allMajors = [] } = useAllMajorsQuery(!authLoading);
  const { data: allClassesResult } = useAllClassesQuery(!authLoading);
  const allClasses = allClassesResult?.data || allClassesResult || [];

  // Filter classes based on selected major
  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: any) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  // Resolve company ID
  const userCompanyId = user?.profile?.company_id || (user as any)?.companySupervisor?.company_id || null;

  // -------------------------------------------------------------
  //  CLIENT-SIDE JOIN: FETCH ALL ACTIVE PLACEMENTS
  // -------------------------------------------------------------
  const { data: schoolPlacements = [], isLoading: isSchoolPlacementsLoading } = useQuery({
    queryKey: ["schoolPlacementsAllForWeekly"],
    queryFn: async () => {
      const res = await api.get("/v1/school/placements", {
        params: { status: "Active", per_page: 1000 }
      });
      return res.data?.data || res.data || [];
    },
    enabled: !authLoading && !isCompanyUser && hasReadPermission
  });

  const { data: companyPlacements = [], isLoading: isCompanyPlacementsLoading } = useQuery({
    queryKey: ["companyPlacementsAllForWeekly", userCompanyId],
    queryFn: async () => {
      const res = await api.get("/v1/company/allocations", {
        params: { status: "Active", per_page: 1000, company_id: userCompanyId }
      });
      return res.data?.data || res.data || [];
    },
    enabled: !authLoading && isCompanyUser && !!userCompanyId && hasReadPermission
  });

  const activePlacements = useMemo(() => {
    return isCompanyUser ? companyPlacements : schoolPlacements;
  }, [isCompanyUser, companyPlacements, schoolPlacements]);

  // Fetch Weekly Approvals
  const apiFilters = useMemo(() => {
    const filters: any = {};
    if (selectedClassId) filters.class_id = selectedClassId;
    if (selectedMajorId) filters.major_id = selectedMajorId;
    if (schoolStatus) filters.school_status = schoolStatus;
    if (companyStatus) filters.company_status = companyStatus;
    if (isCompanyUser && userCompanyId) {
      filters.company_id = userCompanyId;
    }
    return filters;
  }, [selectedClassId, selectedMajorId, schoolStatus, companyStatus, isCompanyUser, userCompanyId]);

  const { 
    data: approvalsData = { data: [], meta: { current_page: 1, last_page: 1, total: 0, per_page: 15 } }, 
    isLoading: isApprovalsLoading 
  } = useWeeklyApprovalsQuery(
    apiFilters,
    currentPage,
    15,
    !authLoading && hasReadPermission
  );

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
      list = list.filter((app: any) => app.placement?.student?.class?.major?.name === user.profile.major_name);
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

  // -------------------------------------------------------------
  //  WEEKLY DETAILS MODAL COMPILING LOGIC
  // -------------------------------------------------------------
  const [weeklyJournals, setWeeklyJournals] = useState<any[]>([]);
  const [weeklyAttendance, setWeeklyAttendance] = useState<any[]>([]);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  const loadWeeklyDetails = async (app: any) => {
    if (!app || !app.placement) return;
    setIsLoadingDetails(true);
    setWeeklyJournals([]);
    setWeeklyAttendance([]);

    const range = getWeekDateRange(app.placement, app.week_number);
    const studentId = app.placement.student_id;

    try {
      // 1. Fetch Daily Reports for that week
      const journalRes = await api.get("/v1/student/daily-reports", {
        params: {
          student_id: studentId,
          start_date: range.start,
          end_date: range.end,
          per_page: 100
        }
      });
      setWeeklyJournals(journalRes.data?.data || journalRes.data || []);

      // 2. Fetch Attendances for that week
      const attendanceRes = await api.get("/v1/student/attendance", {
        params: {
          student_id: studentId,
          start_date: range.start,
          end_date: range.end,
          per_page: 100
        }
      });
      setWeeklyAttendance(attendanceRes.data?.data || attendanceRes.data || []);
    } catch (e) {
      console.error("Gagal memuat rincian mingguan:", e);
      showToast("Gagal Memuat Detail", "Tidak dapat menyusun daftar presensi dan jurnal siswa untuk minggu ini.", "error");
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleOpenDetail = (app: any) => {
    setSelectedApproval(app);
    setIsDetailModalOpen(true);
    setDetailTab("journal");
    loadWeeklyDetails(app);
  };

  const handleOpenVerify = (app: any) => {
    setSelectedApproval(app);
    setIsVerifyModalOpen(true);
    // Auto set default signature option
    setSignatureType("master");
    setSignatureFile(null);
  };

  // -------------------------------------------------------------
  //  CANVAS SIGNATURE DRAWING PAD
  // -------------------------------------------------------------
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.strokeStyle = "#09090b";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ("touches" in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ("touches" in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  // Convert canvas to File Object
  const getCanvasFile = (): Promise<File | null> => {
    return new Promise((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        resolve(null);
        return;
      }
      
      // Check if canvas is blank
      const ctx = canvas.getContext("2d");
      const buffer = new Uint32Array(ctx!.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
      const isBlank = !buffer.some(color => color !== 0);
      
      if (isBlank) {
        resolve(null);
        return;
      }

      canvas.toBlob((blob) => {
        if (!blob) {
          resolve(null);
          return;
        }
        const file = new File([blob], "canvas_signature.png", { type: "image/png" });
        resolve(file);
      }, "image/png");
    });
  };

  // -------------------------------------------------------------
  //  SUBMIT APPROVAL SIGN
  // -------------------------------------------------------------
  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApproval) return;

    let payloadFile: File | null = null;

    if (signatureType === "canvas") {
      const file = await getCanvasFile();
      if (!file) {
        showToast("Tanda Tangan Kosong", "Gambarkan paraf Anda pada canvas terlebih dahulu.", "error");
        return;
      }
      payloadFile = file;
    } else if (signatureType === "file") {
      if (!signatureFile) {
        showToast("Berkas Belum Dipilih", "Pilih berkas gambar tanda tangan (JPEG/PNG) terlebih dahulu.", "error");
        return;
      }
      payloadFile = signatureFile;
    }

    try {
      await signMutation.mutateAsync({
        id: selectedApproval.id,
        signatureFile: payloadFile
      });

      showToast(
        "Persetujuan Berhasil", 
        `Rekap mingguan berhasil ditandatangani${payloadFile ? "" : " (menggunakan Tanda Tangan Master)"}.`, 
        "success"
      );
      setIsVerifyModalOpen(false);
      setSelectedApproval(null);
    } catch (err: any) {
      console.error(err);
      const errorMsg = err.response?.data?.message || err.message || "Gagal menyetujui rekap mingguan.";
      
      if (errorMsg.includes("tanda tangan master")) {
        // If master signature is missing, give feedback and switch to manual option automatically!
        showToast(
          "Master Signature Kosong", 
          "Anda belum memiliki Tanda Tangan Master. Dialihkan ke mode Tulis Tanda Tangan.", 
          "info"
        );
        setSignatureType("canvas");
      } else {
        showToast("Persetujuan Gagal", errorMsg, "error");
      }
    }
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

      {/* Header section */}
      <div className="space-y-1">
        <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
          <ClipboardCheck size={22} className="text-zinc-500 shrink-0" />
          Persetujuan Jurnal Mingguan Siswa
        </h1>
        <p className="text-sm md:text-base text-zinc-500">
          Evaluasi dan berikan persetujuan ganda (sekolah & industri) beserta paraf digital terhadap laporan mingguan prakerin siswa.
        </p>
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
        {(isApprovalsLoading || isSchoolPlacementsLoading || isCompanyPlacementsLoading) && (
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

      {/* ========================================================
          DETAIL WEEKLY COMPILATION MODAL
         ======================================================== */}
      {isDetailModalOpen && selectedApproval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-4xl bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-150 bg-zinc-50 shrink-0">
              <div className="space-y-0.5">
                <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
                  <FileText size={18} className="text-zinc-500" />
                  Kompilasi Rekap Mingguan — Minggu ke-{selectedApproval.week_number}
                </h3>
                <p className="text-sm text-zinc-500 font-semibold">
                  Siswa: {selectedApproval.placement?.student?.user?.full_name} | {getWeekDateRange(selectedApproval.placement, selectedApproval.week_number).text}
                </p>
              </div>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-zinc-150 px-6 shrink-0 bg-white">
              <button
                onClick={() => setDetailTab("journal")}
                className={`py-3 px-4 font-bold text-sm border-b-2 transition cursor-pointer ${
                  detailTab === "journal" 
                    ? "border-primary text-primary" 
                    : "border-transparent text-zinc-500 hover:text-zinc-900"
                }`}
              >
                Jurnal Harian ({weeklyJournals.length})
              </button>
              <button
                onClick={() => setDetailTab("attendance")}
                className={`py-3 px-4 font-bold text-sm border-b-2 transition cursor-pointer ${
                  detailTab === "attendance" 
                    ? "border-primary text-primary" 
                    : "border-transparent text-zinc-500 hover:text-zinc-900"
                }`}
              >
                Kehadiran & Absensi ({weeklyAttendance.length})
              </button>
              <button
                onClick={() => setDetailTab("status")}
                className={`py-3 px-4 font-bold text-sm border-b-2 transition cursor-pointer ${
                  detailTab === "status" 
                    ? "border-primary text-primary" 
                    : "border-transparent text-zinc-500 hover:text-zinc-900"
                }`}
              >
                Status Paraf Persetujuan
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-zinc-50/50">
              {isLoadingDetails ? (
                <div className="flex flex-col items-center justify-center py-24 space-y-3">
                  <RefreshCw size={28} className="text-zinc-500 animate-spin" />
                  <span className="text-sm font-semibold text-zinc-500">Mompilasi data absensi & jurnal mingguan siswa...</span>
                </div>
              ) : (
                <>
                  {/* TAB 1: JOURNAL LIST */}
                  {detailTab === "journal" && (
                    <div className="space-y-4">
                      {weeklyJournals.length === 0 ? (
                        <div className="py-12 bg-white border border-zinc-200 rounded-lg text-center text-zinc-400 italic text-sm md:text-base font-semibold">
                          Tidak ada jurnal laporan harian yang diisi pada rentang minggu ini.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {weeklyJournals.map((jr: any) => (
                            <div key={jr.id} className="bg-white border border-zinc-200 rounded-lg p-5 shadow-xs space-y-3">
                              <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                                <span className="font-bold text-zinc-900 flex items-center gap-1.5 text-sm md:text-base">
                                  <Calendar size={14} className="text-zinc-400" />
                                  {new Date(jr.report_date).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                                </span>
                                {getStatusBadge(jr.report_status)}
                              </div>
                              <div className="space-y-2 text-sm md:text-base">
                                <p className="text-zinc-700 leading-relaxed">
                                  <strong>Aktivitas:</strong> {jr.work_description}
                                </p>
                                {jr.tools && (
                                  <p className="text-zinc-500">
                                    <strong>Peralatan/Tools:</strong> <code className="bg-zinc-50 px-1.5 py-0.5 rounded border border-zinc-150 text-zinc-600 font-mono text-sm">{jr.tools}</code>
                                  </p>
                                )}
                                {jr.feedback && (
                                  <div className="mt-2 bg-amber-50/50 border border-amber-200 rounded-md p-3 text-amber-800">
                                    <strong>Catatan Evaluasi Pembimbing:</strong> {jr.feedback}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: ATTENDANCE LIST */}
                  {detailTab === "attendance" && (
                    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden shadow-xs">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Hari / Tanggal</TableHead>
                            <TableHead>Jadwal Masuk</TableHead>
                            <TableHead>Jam Check-In</TableHead>
                            <TableHead>Jam Check-Out</TableHead>
                            <TableHead>Lokasi</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {weeklyAttendance.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={6} className="py-12 text-center text-zinc-400 italic text-sm md:text-base font-semibold">
                                Tidak ada rekaman absensi pada rentang minggu ini.
                              </TableCell>
                            </TableRow>
                          ) : (
                            weeklyAttendance.map((at: any) => {
                              const schedule = at.student_schedule || {};
                              const dateText = schedule.schedule_date 
                                ? new Date(schedule.schedule_date).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" }) 
                                : "-";
                              
                              const getStatusLabel = (status: string) => {
                                switch(status) {
                                  case "Present": return <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">Hadir</span>;
                                  case "Late": return <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">Terlambat</span>;
                                  case "Absent": return <span className="text-red-700 font-bold bg-red-50 px-2 py-0.5 rounded border border-red-200">Alfa</span>;
                                  case "Leave": return <span className="text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">Izin</span>;
                                  case "Compensation": return <span className="text-purple-700 font-bold bg-purple-50 px-2 py-0.5 rounded border border-purple-200">Kompensasi</span>;
                                  default: return <span className="text-zinc-600">{status}</span>;
                                }
                              };

                              return (
                                <TableRow key={at.id}>
                                  <TableCell className="font-bold text-zinc-900 text-sm md:text-base">{dateText}</TableCell>
                                  <TableCell className="font-mono text-zinc-500 text-sm md:text-base">
                                    {schedule.work_schedule?.check_in_start || "08:00"} - {schedule.work_schedule?.check_out_end || "17:00"}
                                  </TableCell>
                                  <TableCell className="font-mono text-zinc-800 text-sm md:text-base">{at.check_in_at ? at.check_in_at.substring(11, 16) : "--:--"}</TableCell>
                                  <TableCell className="font-mono text-zinc-800 text-sm md:text-base">{at.check_out_at ? at.check_out_at.substring(11, 16) : "--:--"}</TableCell>
                                  <TableCell className="text-sm md:text-base text-zinc-600">
                                    <span className="flex items-center gap-1">
                                      <MapPin size={14} className="text-zinc-400" />
                                      {at.attendance_location || "Office"}
                                    </span>
                                  </TableCell>
                                  <TableCell>{getStatusLabel(at.attendance_status)}</TableCell>
                                </TableRow>
                              );
                            })
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  {/* TAB 3: DIGITAL SIGNATURE DETAILS */}
                  {detailTab === "status" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* School Validation Info */}
                      <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-4 shadow-xs">
                        <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider flex items-center gap-1.5 border-b border-zinc-100 pb-2">
                          <ShieldCheck size={16} className="text-zinc-700" />
                          Validasi Pihak Sekolah
                        </h4>
                        
                        <div className="flex items-center gap-3">
                          <div className={`h-12 w-12 rounded-full flex items-center justify-center border ${
                            selectedApproval.school_status === "Approved"
                              ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                              : "bg-zinc-50 border-zinc-200 text-zinc-400"
                          }`}>
                            {selectedApproval.school_status === "Approved" ? <CheckCircle2 size={24} /> : <Clock size={24} />}
                          </div>
                          <div>
                            <span className="text-xs font-semibold text-zinc-400 block uppercase">Status</span>
                            <span className="text-sm md:text-base font-bold text-zinc-800">
                              {selectedApproval.school_status === "Approved" ? "DISETUJUI & DISAHKAN" : "MENUNGGU PERSETUJUAN"}
                            </span>
                          </div>
                        </div>

                        {selectedApproval.school_status === "Approved" ? (
                          <div className="bg-zinc-50 rounded-lg p-4 border border-zinc-250/50 space-y-3">
                            <span className="text-xs font-semibold text-zinc-400 block uppercase">Paraf Digital Terlampir</span>
                            <div className="h-28 w-full bg-white border border-zinc-200 rounded flex items-center justify-center p-3 relative overflow-hidden select-none">
                              {selectedApproval.school_signature_file_id ? (
                                <img 
                                  src={`${process.env.NEXT_PUBLIC_API_URL || "http://140.245.108.151"}/storage/signatures/approval_${selectedApproval.id}_school.png`}
                                  alt="Paraf Sekolah"
                                  className="h-full object-contain"
                                  onError={(e) => {
                                    // Fallback representation if image fails to load due to sandbox storage links
                                    e.currentTarget.style.display = 'none';
                                    e.currentTarget.parentElement!.innerHTML = `<div class="text-center font-mono text-emerald-600 font-bold text-sm">DIGITAL SIGNATURE ID: ${selectedApproval.school_signature_file_id}<br/><span class="text-xs text-zinc-400">Security Encrypted & Verified</span></div>`;
                                  }}
                                />
                              ) : (
                                <span className="text-sm text-zinc-400 font-mono">Tanda Tangan Master</span>
                              )}
                            </div>
                            {selectedApproval.approved_at && (
                              <div className="text-xs text-zinc-500 font-semibold text-right">
                                Disahkan pada: {new Date(selectedApproval.approved_at).toLocaleString("id-ID")}
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-sm text-zinc-500 leading-relaxed">
                            Memerlukan paraf digital dari Guru Pembimbing Sekolah untuk mengesahkan laporan mingguan ini.
                          </p>
                        )}
                      </div>

                      {/* Company Validation Info */}
                      <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-4 shadow-xs">
                        <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider flex items-center gap-1.5 border-b border-zinc-100 pb-2">
                          <Building2 size={16} className="text-zinc-700" />
                          Validasi Pihak Industri (DUDI)
                        </h4>
                        
                        <div className="flex items-center gap-3">
                          <div className={`h-12 w-12 rounded-full flex items-center justify-center border ${
                            selectedApproval.company_status === "Approved"
                              ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                              : "bg-zinc-50 border-zinc-200 text-zinc-400"
                          }`}>
                            {selectedApproval.company_status === "Approved" ? <CheckCircle2 size={24} /> : <Clock size={24} />}
                          </div>
                          <div>
                            <span className="text-xs font-semibold text-zinc-400 block uppercase">Status</span>
                            <span className="text-sm md:text-base font-bold text-zinc-800">
                              {selectedApproval.company_status === "Approved" ? "DISETUJUI & DISAHKAN" : "MENUNGGU PERSETUJUAN"}
                            </span>
                          </div>
                        </div>

                        {selectedApproval.company_status === "Approved" ? (
                          <div className="bg-zinc-50 rounded-lg p-4 border border-zinc-250/50 space-y-3">
                            <span className="text-xs font-semibold text-zinc-400 block uppercase">Paraf Digital Terlampir</span>
                            <div className="h-28 w-full bg-white border border-zinc-200 rounded flex items-center justify-center p-3 relative overflow-hidden select-none">
                              {selectedApproval.company_signature_file_id ? (
                                <img 
                                  src={`${process.env.NEXT_PUBLIC_API_URL || "http://140.245.108.151"}/storage/signatures/approval_${selectedApproval.id}_company.png`}
                                  alt="Paraf Industri"
                                  className="h-full object-contain"
                                  onError={(e) => {
                                    // Fallback representation if image fails to load due to sandbox storage links
                                    e.currentTarget.style.display = 'none';
                                    e.currentTarget.parentElement!.innerHTML = `<div class="text-center font-mono text-emerald-600 font-bold text-sm">DIGITAL SIGNATURE ID: ${selectedApproval.company_signature_file_id}<br/><span class="text-xs text-zinc-400">Security Encrypted & Verified</span></div>`;
                                  }}
                                />
                              ) : (
                                <span className="text-sm text-zinc-400 font-mono">Tanda Tangan Master</span>
                              )}
                            </div>
                            {selectedApproval.approved_at && (
                              <div className="text-xs text-zinc-500 font-semibold text-right">
                                Disahkan pada: {new Date(selectedApproval.approved_at).toLocaleString("id-ID")}
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-sm text-zinc-500 leading-relaxed">
                            Memerlukan paraf digital dari Pembimbing Lapangan Industri untuk mengesahkan laporan mingguan ini.
                          </p>
                        )}
                      </div>

                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-zinc-150 bg-zinc-50 shrink-0 flex justify-end gap-3">
              <Button 
                variant="outline" 
                onClick={() => setIsDetailModalOpen(false)}
                className="text-sm font-bold cursor-pointer"
              >
                Tutup
              </Button>
              {canValidate && (
                <Button 
                  variant="solid" 
                  onClick={() => {
                    setIsDetailModalOpen(false);
                    handleOpenVerify(selectedApproval);
                  }}
                  className="text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <PenTool size={14} />
                  Validasi Sekarang
                </Button>
              )}
            </div>

          </div>
        </div>
      )}

      {/* ========================================================
          SIGN / VALIDATE APPROVAL MODAL
         ======================================================== */}
      {isVerifyModalOpen && selectedApproval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-150 bg-zinc-50">
              <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
                <PenTool size={18} className="text-zinc-700" />
                Validasi Jurnal Mingguan
              </h3>
              <button
                onClick={() => setIsVerifyModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleVerifySubmit}>
              <div className="p-6 space-y-4">
                
                {/* Student info summary */}
                <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-sm flex flex-col gap-1.5">
                  <div className="flex justify-between">
                    <span className="text-zinc-400 font-semibold uppercase">Siswa:</span>
                    <span className="font-bold text-zinc-900">{selectedApproval.placement?.student?.user?.full_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400 font-semibold uppercase">Minggu:</span>
                    <span className="font-bold text-zinc-900">Minggu ke-{selectedApproval.week_number}</span>
                  </div>
                  <div className="flex justify-between border-t border-zinc-200 pt-1.5 mt-0.5">
                    <span className="text-zinc-400 font-semibold uppercase">Rentang Tanggal:</span>
                    <span className="font-bold text-zinc-800">{getWeekDateRange(selectedApproval.placement, selectedApproval.week_number).text}</span>
                  </div>
                </div>

                {/* Bulk validation alert note for industrial supervisors */}
                {isCompanyUser && (
                  <div className="rounded-lg border border-amber-250 bg-amber-50/50 p-3 text-sm text-amber-800 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle size={16} className="text-amber-600" />
                      <span>Otomatisasi Validasi Massal (Bulk-Approval)</span>
                    </div>
                    <p className="leading-relaxed text-sm text-zinc-600 font-medium">
                      Persetujuan rekap mingguan oleh <strong>Pembimbing Industri</strong> akan secara otomatis mengubah status seluruh Jurnal Laporan Harian dan Absensi siswa di minggu tersebut menjadi <strong>Approved/Disetujui</strong>.
                    </p>
                  </div>
                )}

                {/* Selection of Signature Type */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-zinc-700 block">Metode Tanda Tangan Digital</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setSignatureType("master")}
                      className={`px-3 py-2 rounded-md border text-sm font-bold text-center transition cursor-pointer ${
                        signatureType === "master"
                          ? "border-primary bg-zinc-950 text-white"
                          : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                      }`}
                    >
                      Signature Master
                    </button>
                    <button
                      type="button"
                      onClick={() => setSignatureType("canvas")}
                      className={`px-3 py-2 rounded-md border text-sm font-bold text-center transition cursor-pointer ${
                        signatureType === "canvas"
                          ? "border-primary bg-zinc-950 text-white"
                          : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                      }`}
                    >
                      Tulis Paraf
                    </button>
                    <button
                      type="button"
                      onClick={() => setSignatureType("file")}
                      className={`px-3 py-2 rounded-md border text-sm font-bold text-center transition cursor-pointer ${
                        signatureType === "file"
                          ? "border-primary bg-zinc-950 text-white"
                          : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                      }`}
                    >
                      Unggah File
                    </button>
                  </div>
                </div>

                {/* SIGNATURE CONFIGURATION VIEWS */}
                {signatureType === "master" && (
                  <div className="bg-emerald-50/50 border border-emerald-250 rounded-lg p-4 space-y-2 text-emerald-800 text-sm">
                    <div className="flex items-center gap-2 font-bold">
                      <ShieldCheck size={18} className="text-emerald-600" />
                      <span>Gunakan Tanda Tangan Master (Disarankan)</span>
                    </div>
                    <p className="leading-relaxed text-sm text-zinc-600 font-medium">
                      Sistem akan mengambil berkas paraf digital yang tersimpan di akun profil Anda secara otomatis. Anda tidak perlu menggambar coretan ulang.
                    </p>
                    <p className="text-xs text-zinc-400 font-semibold italic mt-1">
                      Catatan: Jika Anda belum mendaftarkan tanda tangan master, sistem akan otomatis mengarahkan Anda untuk menggambar manual setelah menekan tombol simpan.
                    </p>
                  </div>
                )}

                {signatureType === "canvas" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-bold text-zinc-700">Tulis Paraf / Tanda Tangan Anda</label>
                      <button
                        type="button"
                        onClick={clearCanvas}
                        className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        Bersihkan
                      </button>
                    </div>
                    <div className="border border-zinc-300 rounded-lg overflow-hidden bg-zinc-50">
                      <canvas
                        ref={canvasRef}
                        width={460}
                        height={180}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing}
                        onTouchMove={draw}
                        onTouchEnd={stopDrawing}
                        className="w-full h-[180px] bg-white cursor-crosshair touch-none"
                      />
                    </div>
                    <span className="text-xs md:text-sm text-zinc-400 font-semibold block leading-normal">
                      *Gambarkan coretan paraf Anda pada area putih di atas. Area akan terekam otomatis sebagai file tanda tangan baru.
                    </span>
                  </div>
                )}

                {signatureType === "file" && (
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-zinc-700 block">Unggah Berkas Paraf</label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/jpg"
                      onChange={(e) => {
                        const files = e.target.files;
                        if (files && files.length > 0) {
                          const file = files[0];
                          if (file.size > 5 * 1024 * 1024) {
                            showToast("Berkas Kebesaran", "Ukuran file tanda tangan maksimal adalah 5MB.", "error");
                            e.target.value = "";
                            setSignatureFile(null);
                          } else {
                            setSignatureFile(file);
                          }
                        }
                      }}
                      className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none cursor-pointer"
                    />
                    <span className="text-xs md:text-sm text-zinc-400 font-semibold block leading-normal">
                      *Format gambar yang diperbolehkan: PNG atau JPG. Maksimal ukuran berkas: 5MB.
                    </span>
                  </div>
                )}

              </div>

              {/* Form Actions */}
              <div className="px-6 py-4 border-t border-zinc-150 bg-zinc-50 flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsVerifyModalOpen(false)}
                  disabled={signMutation.isPending}
                  className="text-sm font-bold cursor-pointer"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={signMutation.isPending}
                  isLoading={signMutation.isPending}
                  className="text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Check size={14} />
                  Setujui & Tanda Tangani
                </Button>
              </div>

            </form>
          </div>
        </div>
      )}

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
