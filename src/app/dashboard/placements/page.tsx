"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import MissingRelationAlert from "@/components/ui/MissingRelationAlert";
import Toast from "@/components/ui/Toast";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import Badge from "@/components/ui/Badge";
import PlacementDetailModal from "./_components/PlacementDetailModal";
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell, 
  TablePagination 
} from "@/components/ui/Table";
import { 
  MapPin, 
  PlusCircle, 
  RefreshCw, 
  Edit2, 
  Trash2, 
  Info,
  Calendar,
  Building2,
  CheckCircle,
  Eye,
  X,
  ShieldAlert,
  Download,
  Loader2
} from "lucide-react";

export default function PlacementsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Pagination & Filter States
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPeriod, setFilterPeriod] = useState("");
  const [filterCompany, setFilterCompany] = useState("");
  const [filterSupervisor, setFilterSupervisor] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [perPage, setPerPage] = useState(10);
  const [isExporting, setIsExporting] = useState(false);
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State
  const [selectedPlacementDetail, setSelectedPlacementDetail] = useState<any>(null);

  // Reset to page 1 on search or filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, filterPeriod, filterCompany, filterSupervisor, filterStatus]);

  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    showCancel: false,
    onConfirm: () => {}
  });

  const canRead = hasRole("Super Admin") || hasPermission("placements:read");
  const canCreate = hasRole("Super Admin") || hasPermission("placements:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("placements:update");
  const canDelete = hasRole("Super Admin") || hasPermission("placements:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Penempatan & Plotting Siswa");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan") || hasRole("Admin Pembimbing Perusahaan");
  const companyId = user?.company_id || user?.profile?.company_id || (user as any)?.companySupervisor?.company_id;

  const isSchoolSupervisor = hasRole("Pembimbing Sekolah");
  const supervisorId = user?.profile?.school_supervisor_id || (user as any)?.schoolSupervisor?.id;

  const isWaliKelas = hasRole("Wali Kelas");
  const classId = user?.profile?.class_id || (user as any)?.teacherClass?.id;

  const isKaprog = hasRole("Kaprog/Kaprodi");
  const majorId = user?.profile?.major_id || (user as any)?.headOfMajor?.id;

  if (!authLoading && isCompanyUser && !companyId) return <MissingRelationAlert type="company" />;
  if (!authLoading && isSchoolSupervisor && !supervisorId) return <MissingRelationAlert type="supervisor" />;
  if (!authLoading && isWaliKelas && !classId) return <MissingRelationAlert type="class" />;
  if (!authLoading && isKaprog && !majorId) return <MissingRelationAlert type="major" />;

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        showToast("Berhasil", msg, "success");
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [allPeriods, setAllPeriods] = useState<any[]>([]);
  const [allCompanies, setAllCompanies] = useState<any[]>([]);
  const [allSupervisors, setAllSupervisors] = useState<any[]>([]);
  const [profileStudentsData, setProfileStudentsData] = useState<any[]>([]);
  const [placementsResult, setPlacementsResult] = useState<any>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 }
  });
  const [isPlacementsLoading, setIsPlacementsLoading] = useState(true);

  // Fetch metadata on mount
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchMetadata = async () => {
      try {
        const [periodsRes, companiesRes, supervisorsRes] = await Promise.all([
          api.get("/v1/school/internship-periods", { params: { per_page: 10 } }),
          api.get("/v1/school/companies", { params: { per_page: 10 } }),
          api.get("/v1/school/supervisors", { params: { per_page: 10 } })
        ]);
        if (!isMounted) return;
        setAllPeriods(periodsRes.data?.data || []);
        setAllCompanies(companiesRes.data?.data || []);
        setAllSupervisors(supervisorsRes.data?.data?.data || supervisorsRes.data?.data || []);

        const isWaliKelas = hasRole("Wali Kelas");
        const isKaprog = hasRole("Kaprog/Kaprodi");
        if (isKaprog && user?.profile?.major_id) {
          const res = await api.get("/v1/school/students", { params: { major_id: user.profile.major_id, per_page: 10 } });
          if (isMounted) setProfileStudentsData(res.data?.data?.data || res.data?.data || []);
        } else if (isWaliKelas && user?.profile?.class_id) {
          const res = await api.get("/v1/school/students", { params: { class_id: user.profile.class_id, per_page: 10 } });
          if (isMounted) setProfileStudentsData(res.data?.data?.data || res.data?.data || []);
        }
      } catch (err) {
        console.error("Gagal mengambil metadata:", err);
      }
    };
    fetchMetadata();
    return () => { isMounted = false; };
  }, [authLoading, user]);

  const assignmentError = useMemo(() => {
    if (isWaliKelas && !user?.profile?.class_name) return "Wali Kelas";
    if (isKaprog && !user?.profile?.major_name) return "Kaprog/Kaprodi";
    return "";
  }, [isWaliKelas, isKaprog, user]);

  const fetchPlacements = async () => {
    if (authLoading) return;
    if (assignmentError) {
      setIsPlacementsLoading(false);
      return;
    }

    try {
      setIsPlacementsLoading(true);
      const loggedInSupervisor = hasRole("Pembimbing Sekolah")
        ? allSupervisors.find(
            (s: any) =>
              s.user_id === user?.id ||
              s.user?.id === user?.id ||
              (user?.profile?.nip && s.employee_number === user.profile.nip)
          )
        : null;

      const supervisorIdToUse = loggedInSupervisor ? String(loggedInSupervisor.id) : filterSupervisor;

      const params: Record<string, unknown> = { page: currentPage, per_page: perPage };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      if (filterPeriod) {
        params.internship_period_id = filterPeriod;
      }
      if (filterCompany) {
        params.company_id = filterCompany;
      } else if (isCompanyUser && companyId) {
        params.company_id = companyId;
      }
      if (supervisorIdToUse) {
        params.school_supervisor_id = supervisorIdToUse;
      }
      if (filterStatus) {
        params.status = filterStatus;
      }
      
      if (isWaliKelas && classId) {
        params.class_id = classId;
      }
      if (isKaprog && majorId) {
        params.major_id = majorId;
      }

      const res = await api.get("/v1/school/placements", { params });
      setPlacementsResult({
        data: res.data?.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || perPage
        }
      });
    } catch (err) {
      console.error("Gagal mengambil penempatan:", err);
    } finally {
      setIsPlacementsLoading(false);
    }
  };

  useEffect(() => {
    fetchPlacements();
  }, [currentPage, perPage, debouncedSearch, filterPeriod, filterCompany, filterSupervisor, filterStatus, allSupervisors, authLoading, user]);

  const placementsList = placementsResult.data;
  const pagination = placementsResult.pagination;

  const filteredPlacementsList = useMemo(() => {
    let list = placementsList;

    if (isKaprog || isWaliKelas) {
      if (profileStudentsData && profileStudentsData.length > 0) {
        const studentIds = new Set(profileStudentsData.map((s: any) => s.id));
        list = list.filter((item: any) => studentIds.has(item.student?.id));
      } else {
        list = [];
      }
    }

    return list;
  }, [placementsList, isKaprog, isWaliKelas, profileStudentsData]);

  const handleEditPlacement = (id: number) => {
    router.push(`/dashboard/placements/${id}/edit`);
  };

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDeletePlacement = (targetPlacement: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Penempatan Siswa",
      message: `Apakah Anda yakin ingin menghapus plotting penempatan untuk siswa '${targetPlacement.student?.full_name || "Siswa"}'?`,
      type: "warning",
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        try {
          await api.delete(`/v1/school/placements/${targetPlacement.id}`);
          showToast("Berhasil", "Plotting penempatan siswa berhasil dihapus.", "success");
          fetchPlacements();
        } catch (err: any) {
          console.error("Failed to delete placement:", err);
          const errorMsg = err.response?.data?.message || "Gagal menghapus penempatan siswa.";
          showToast("Gagal", errorMsg, "error");
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
          closeAlert();
        }
      }
    });
  };

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (assignmentError) {
    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        <div className="bg-white border border-zinc-200 p-8 rounded-lg shadow-sm text-center max-w-3xl mx-auto space-y-4">
          <ShieldAlert size={48} className="text-zinc-400 mx-auto" />
          <h3 className="text-lg font-bold text-zinc-900">Akses Terbatas: Kelas/Jurusan Belum Ditetapkan</h3>
          <p className="text-sm text-zinc-500 leading-relaxed">
            Akun Anda terdaftar sebagai <span className="font-bold text-zinc-800">{assignmentError}</span>, namun sekolah belum menetapkan kelas atau jurusan yang Anda kelola pada profil Anda.
          </p>
          <p className="text-sm text-zinc-500">
            Silakan hubungi staf **Hubin** atau **Super Admin** untuk memperbarui data penugasan kelas/jurusan Anda di panel manajemen pengguna.
          </p>
        </div>
      </div>
    );
  }

  if (isCompanyUser && !companyId && !hasRole("Super Admin")) {
    return <MissingRelationAlert type="company" />;
  }

  // Count active placements
  const activeCount = placementsList.filter((p: any) => p.status === "Active").length;

  const getStatusBadge = (status: string) => {
    if (status === "Active") return "bg-emerald-100/60 text-emerald-800 border-emerald-200";
    if (status === "Pending") return "bg-amber-100/60 text-amber-800 border-amber-200";
    if (status === "Draft") return "bg-blue-100/60 text-blue-800 border-blue-200";
    if (status === "Completed") return "bg-zinc-100 text-zinc-800 border-zinc-200";
    return "bg-red-100/60 text-red-800 border-red-200";
  };

  const translateStatus = (status: string) => {
    if (status === "Active") return "Aktif";
    if (status === "Pending") return "Menunggu";
    if (status === "Draft") return "Draft";
    if (status === "Completed") return "Selesai";
    if (status === "Cancelled") return "Dibatalkan";
    if (status === "Dropped") return "Dropped";
    return status;
  };

  const getPlacementTypeLabel = (type: string) => {
    if (type === "Industry") return "Industri";
    if (type === "Entrepreneurship") return "Wirausaha";
    return type;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={2000}
      />

      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        showCancel={alertConfig.showCancel}
        onConfirm={alertConfig.onConfirm}
        onClose={closeAlert}
      />

      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <MapPin size={24} className="text-zinc-500 shrink-0" />
            Penempatan & Plotting Siswa
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Kelola penempatan magang siswa SMK ke mitra industri (DUDI) dan plot guru pembimbing sekolah.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <Button
            variant="solid"
            size="md"
            onClick={async () => {
              try {
                setIsExporting(true);
                const params: Record<string, any> = { format: "excel" };
                if (filterCompany) params.company_id = filterCompany;
                if (filterStatus) params.status = filterStatus;
                if (searchTerm.trim()) params.search = searchTerm.trim();

                const response = await api.get("/v1/school/reports/placements/export", {
                  params,
                  responseType: "blob",
                });

                const blob = new Blob([response.data], {
                  type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                });
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.setAttribute("download", `Rekap_Penempatan_Magang_${new Date().toISOString().split("T")[0]}.xlsx`);
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.URL.revokeObjectURL(url);

                showToast("Berhasil", "Data penempatan magang berhasil diekspor ke Excel.", "success");
              } catch (err: any) {
                console.error(err);
                showToast("Gagal", err?.response?.data?.message || "Gagal mengekspor data penempatan.", "error");
              } finally {
                setIsExporting(false);
              }
            }}
            disabled={isExporting || isPlacementsLoading}
            className="flex items-center gap-2 shadow-sm bg-emerald-700 hover:bg-emerald-600 border-none"
          >
            {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            Ekspor Excel
          </Button>
          <Button
            variant="outline"
            size="md"
            onClick={async () => {
              try {
                setIsExporting(true);
                const params: Record<string, any> = { format: "pdf" };
                if (filterCompany) params.company_id = filterCompany;
                if (filterStatus) params.status = filterStatus;
                if (searchTerm.trim()) params.search = searchTerm.trim();

                const response = await api.get("/v1/school/reports/placements/export", {
                  params,
                  responseType: "blob",
                });

                const blob = new Blob([response.data], { type: "application/pdf" });
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.setAttribute("download", `Rekap_Penempatan_Magang_${new Date().toISOString().split("T")[0]}.pdf`);
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.URL.revokeObjectURL(url);

                showToast("Berhasil", "Data penempatan magang berhasil diekspor ke PDF.", "success");
              } catch (err: any) {
                console.error(err);
                showToast("Gagal", err?.response?.data?.message || "Gagal mengekspor data penempatan ke PDF.", "error");
              } finally {
                setIsExporting(false);
              }
            }}
            disabled={isExporting || isPlacementsLoading}
            className="flex items-center gap-2"
          >
            {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            Ekspor PDF
          </Button>
          {canCreate && (
            <Button
              variant="solid"
              size="md"
              onClick={() => router.push("/dashboard/placements/create")}
              className="flex items-center gap-1.5 shadow-sm"
            >
              <PlusCircle size={14} />
              Plot Penempatan
            </Button>
          )}
        </div>
      </div>

      {/* Grid Statistik */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Total Penempatan Siswa"
          value={pagination.total}
          icon={MapPin}
        />
        <StatCard
          title="Siswa Status Aktif"
          value={activeCount}
          icon={CheckCircle}
        />
      </div>

      {/* Filter & Pencarian */}
      <div className="bg-white border border-zinc-200 p-4 rounded-lg shadow-sm space-y-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          
          <div className="sm:col-span-2">
            <SearchInput
              placeholder="Cari nama siswa atau perusahaan..."
              value={searchTerm}
              onChange={setSearchTerm}
            />
          </div>

          <div>
            <Select
              value={filterPeriod}
              onChange={(e) => setFilterPeriod(e.target.value)}
              options={[
                { value: "", label: "Semua Periode PKL" },
                ...allPeriods.map((p: any) => ({ value: p.id.toString(), label: p.name }))
              ]}
            />
          </div>

          <div>
            <Select
              value={filterCompany}
              onChange={(e) => setFilterCompany(e.target.value)}
              options={[
                { value: "", label: "Semua Perusahaan" },
                ...allCompanies.map((c: any) => ({ value: c.id.toString(), label: c.name }))
              ]}
            />
          </div>

          <div>
            <Select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              options={[
                { value: "", label: "Semua Status" },
                { value: "Draft", label: "Draft" },
                { value: "Pending", label: "Menunggu" },
                { value: "Active", label: "Aktif" },
                { value: "Completed", label: "Selesai" },
                { value: "Cancelled", label: "Dibatalkan" },
                { value: "Dropped", label: "Dropped" }
              ]}
            />
          </div>

        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 pt-1">
          {canCreate && (
            <div>
              <Select
                value={filterSupervisor}
                onChange={(e) => setFilterSupervisor(e.target.value)}
                options={[
                  { value: "", label: "Semua Guru Pembimbing" },
                  ...allSupervisors.map((s: any) => ({
                    value: s.id.toString(),
                    label: s.full_name || s.user?.full_name || s.employee_number || "Guru"
                  }))
                ]}
              />
            </div>
          )}

          <div>
            <Select
              value={perPage.toString()}
              onChange={(e) => {
                setPerPage(parseInt(e.target.value));
                setCurrentPage(1);
              }}
              options={[
                { value: "10", label: "10 per halaman" },
                { value: "25", label: "25 per halaman" },
                { value: "50", label: "50 per halaman" }
              ]}
            />
          </div>
        </div>
      </div>

      {/* Tabel Data */}
      <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
        {isPlacementsLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          </div>
        )}

        <div className={`overflow-x-auto transition duration-250 ${isPlacementsLoading ? "blur-[1.5px]" : ""}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center w-12">No</TableHead>
                <TableHead>Nama Siswa / NIS</TableHead>
                <TableHead>Tipe</TableHead>
                <TableHead>Perusahaan Mitra / DUDI</TableHead>
                <TableHead>Pembimbing Sekolah</TableHead>
                <TableHead>Template Nilai</TableHead>
                <TableHead>Rentang Tanggal</TableHead>
                <TableHead className="text-center w-28">Status</TableHead>
                <TableHead className="text-right w-24">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPlacementsList.length === 0 && !isPlacementsLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-20 text-center text-zinc-400 italic">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Belum ada plotting penempatan siswa yang diinisialisasi.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredPlacementsList.map((p: any, index: number) => {
                  const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;

                  const formatDate = (dateStr?: string) => {
                    if (!dateStr) return "-";
                    const date = new Date(dateStr);
                    return date.toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "2-digit"
                    });
                  };

                  return (
                    <TableRow key={p.id}>
                      <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                        {rowNumber}
                      </TableCell>

                      <TableCell className="font-bold text-zinc-950">
                        <div>{p.student?.full_name || "Siswa"}</div>
                        <div className="text-sm font-medium text-zinc-500 font-mono mt-0.5">{p.student?.student_number}</div>
                      </TableCell>

                      <TableCell className="font-semibold text-sm">
                        <Badge variant={p.placement_type === "Industry" ? "success" : "neutral"}>
                          {getPlacementTypeLabel(p.placement_type)}
                        </Badge>
                      </TableCell>

                      <TableCell className="font-bold text-zinc-800">
                        {p.company ? (
                          <div>
                            <div>{p.company.name}</div>
                            {p.company_branch && (
                              <div className="text-sm font-medium text-zinc-500 mt-0.5">Cabang: {p.company_branch.name}</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-zinc-400 italic font-medium">Bukan Industri / Wirausaha</span>
                        )}
                      </TableCell>

                      <TableCell className="font-semibold text-zinc-800">
                        {p.school_supervisor?.full_name || p.school_supervisor?.employee_number || "-"}
                      </TableCell>

                      <TableCell className="font-semibold text-zinc-800 text-sm">
                        {p.school_assessment_template?.name || p.assessment_template?.name || "-"}
                      </TableCell>

                      <TableCell className="font-mono text-zinc-600 text-sm">
                        {formatDate(p.start_date)} - {formatDate(p.end_date)}
                      </TableCell>

                      <TableCell className="text-center w-28">
                        {p.status === "Active" ? (
                          <Badge variant="success">{translateStatus(p.status)}</Badge>
                        ) : p.status === "Done" ? (
                          <Badge variant="neutral">{translateStatus(p.status)}</Badge>
                        ) : p.status === "Terminated" ? (
                          <Badge variant="danger">{translateStatus(p.status)}</Badge>
                        ) : (
                          <Badge variant="warning">{translateStatus(p.status)}</Badge>
                        )}
                      </TableCell>

                      <TableCell className="text-right w-24">
                        <div className="flex justify-end items-center gap-2">
                          <Button
                            variant="outline"
                            size="icon-sm"
                            onClick={() => setSelectedPlacementDetail(p)}
                            title="Detail Penempatan"
                            aria-label={`Detail penempatan ${p.student?.user?.full_name || p.student?.full_name || "Siswa"}`}
                          >
                            <Eye size={13} />
                          </Button>
                          {canUpdate && (
                            <Button
                              variant="outline"
                              size="icon-sm"
                              onClick={() => handleEditPlacement(p.id)}
                              title="Sunting Penempatan"
                              aria-label={`Sunting penempatan ${p.student?.user?.full_name || p.student?.full_name || "Siswa"}`}
                            >
                              <Edit2 size={13} />
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              variant="danger"
                              size="icon-sm"
                              onClick={() => handleDeletePlacement(p.id)}
                              title="Hapus Penempatan"
                              aria-label={`Hapus penempatan ${p.student?.user?.full_name || p.student?.full_name || "Siswa"}`}
                            >
                              <Trash2 size={13} />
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

        <TablePagination
          current_page={pagination.current_page}
          last_page={pagination.last_page}
          total={pagination.total}
          per_page={pagination.per_page}
          dataCount={filteredPlacementsList.length}
          onPageChange={(page) => setCurrentPage(page)}
          isLoading={isPlacementsLoading}
        />
      </div>

      {/* Detail Penempatan Modal */}
      <PlacementDetailModal
        placement={selectedPlacementDetail}
        onClose={() => setSelectedPlacementDetail(null)}
      />

    </div>
  );
}
