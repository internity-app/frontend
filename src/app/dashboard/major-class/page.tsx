"use client";

import React, { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { MajorDetailModal } from "./_components/MajorDetailModal";
import { MajorFormModal } from "./_components/MajorFormModal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import AlertModal from "@/components/ui/AlertModal";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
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
  BookOpen, 
  Layers, 
  GraduationCap, 
  RefreshCw, 
  Edit2, 
  Trash2, 
  Save, 
  Info,
  PlusCircle,
  X,
  ArrowRight,
  Eye
} from "lucide-react";

export default function MajorClassPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Selection State: Menyimpan ID Jurusan yang sedang diklik/dipilih
  const [selectedMajorId, setSelectedMajorId] = useState<number | null>(null);

  // ==========================================
  //  Jurusan Page & Filter States
  // ==========================================
  const [majorsPage, setMajorsPage] = useState(1);
  const [majorsSearch, setMajorsSearch] = useState("");
  const majorsDebouncedSearch = useDebounce(majorsSearch, 400);

  // Modal States untuk Jurusan (Create/Edit)
  const [isMajorModalOpen, setIsMajorModalOpen] = useState(false);
  const [editingMajorId, setEditingMajorId] = useState<number | null>(null);

  // Modal State untuk Detail Jurusan
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [detailMajor, setDetailMajor] = useState<any>(null);

  // ==========================================
  //  Kelas Page & Filter States
  // ==========================================
  const [classesPage, setClassesPage] = useState(1);
  const [classesSearch, setClassesSearch] = useState("");
  const classesDebouncedSearch = useDebounce(classesSearch, 400);

  // General States
  const [errorMsg, setErrorMsg] = useState("");
  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const [alertConfig, setAlertConfig] = useState({
    isOpen: false,
    title: "",
    message: "",
    showCancel: false,
    onConfirm: () => {}
  });

  // Reset to page 1 on search change
  useEffect(() => {
    setMajorsPage(1);
  }, [majorsDebouncedSearch]);

  useEffect(() => {
    setClassesPage(1);
  }, [classesDebouncedSearch]);

  const canRead = hasRole("Super Admin") || hasPermission("classes:read");
  const canCreate = hasRole("Super Admin") || hasPermission("classes:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("classes:update");
  const canDelete = hasRole("Super Admin") || hasPermission("classes:delete");

  // Cek otorisasi baca halaman
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // Sinkronisasi judul header
  useEffect(() => {
    setHeaderTitle("Data Akademik > Kelola Jurusan & Kelas");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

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
    setAlertConfig(prev => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  MANUAL FETCHING SYSTEM
  // ==========================================
  const [majorsResult, setMajorsResult] = useState<any>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } });
  const [isMajorsLoading, setIsMajorsLoading] = useState(true);

  const [classesResult, setClassesResult] = useState<any>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } });
  const [isClassesLoading, setIsClassesLoading] = useState(false);

  const [supervisors, setSupervisors] = useState<any[]>([]);
  const [allMajors, setAllMajors] = useState<any[]>([]);
  const [allClassesResult, setAllClassesResult] = useState<any[]>([]);

  // 1. Fetch static dependencies on mount
  const fetchStaticDependencies = async () => {
    if (authLoading) return;
    try {
      const [supervisorsRes, allMajorsRes, allClassesRes] = await Promise.all([
        api.get("/v1/school/supervisors", { params: { per_page: 10 } }),
        api.get("/v1/school/majors", { params: { per_page: 10 } }),
        api.get("/v1/school/classes", { params: { per_page: 10 } })
      ]);
      setSupervisors(supervisorsRes.data?.data || []);
      setAllMajors(allMajorsRes.data?.data?.data || allMajorsRes.data?.data || []);
      setAllClassesResult(allClassesRes.data?.data?.data || allClassesRes.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStaticDependencies();
  }, [authLoading]);

  // 2. Fetch majors paginated/searched
  const fetchMajors = async () => {
    if (authLoading) return;
    try {
      setIsMajorsLoading(true);
      const params: Record<string, unknown> = { page: majorsPage, per_page: 10 };
      if (majorsDebouncedSearch.trim()) {
        params.search = majorsDebouncedSearch.trim();
      }
      const res = await api.get("/v1/school/majors", { params });
      setMajorsResult({
        data: res.data?.data?.data || res.data?.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || 10
        }
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsMajorsLoading(false);
    }
  };

  useEffect(() => {
    fetchMajors();
  }, [majorsPage, majorsDebouncedSearch, authLoading]);

  // 3. Fetch classes paginated/searched/filtered
  const fetchClasses = async () => {
    if (authLoading || selectedMajorId === null) {
      setClassesResult({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } });
      return;
    }
    try {
      setIsClassesLoading(true);
      const params: Record<string, unknown> = { 
        page: classesPage, 
        per_page: 10,
        major_id: selectedMajorId
      };
      if (classesDebouncedSearch.trim()) {
        params.search = classesDebouncedSearch.trim();
      }
      const res = await api.get("/v1/school/classes", { params });
      setClassesResult({
        data: res.data?.data?.data || res.data?.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || 10
        }
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsClassesLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, [selectedMajorId, classesPage, classesDebouncedSearch, authLoading]);

  const majors = majorsResult.data;
  const majorsPagination = majorsResult.pagination;

  const classes = classesResult.data;
  const classesPagination = classesResult.pagination;

  // ==========================================
  //  ROLE BASED FILTERING & AUTO-SELECTION
  // ==========================================
  const currentSupervisor = supervisors?.find((s: any) => s.user_id === user?.id);
  const supervisorId = currentSupervisor?.id;

  // Cari kelas wali dari daftar kelas global
  const homeroomClass = allClassesResult?.find((cls: any) => cls.homeroom_teacher?.id === supervisorId);
  
  // Tentukan Wali Kelas dan Kaprog secara dinamis berdasarkan data penugasan database
  const isWali = !hasRole("Super Admin") && !hasPermission("classes:create") && !!homeroomClass;
  const isKaprog = !hasRole("Super Admin") && !hasPermission("classes:create") && allMajors.some((m: any) => m.head_of_major?.id === supervisorId);
  const homeroomClassMajorId = homeroomClass?.major?.id;

  // Filter Jurusan
  const filteredMajors = isWali
    ? (homeroomClassMajorId ? allMajors.filter((m: any) => m.id === homeroomClassMajorId) : [])
    : (isKaprog ? allMajors.filter((m: any) => m.head_of_major?.id === supervisorId) : majors);

  const showMajorsPagination = !isWali && !isKaprog;

  // Auto-select ID pertama saat data jurusan selesai dimuat
  useEffect(() => {
    if (filteredMajors && filteredMajors.length > 0) {
      const exists = filteredMajors.some((m: any) => m.id === selectedMajorId);
      if (!exists || selectedMajorId === null) {
        setSelectedMajorId(filteredMajors[0].id);
      }
    } else {
      setSelectedMajorId(null);
    }
  }, [filteredMajors, selectedMajorId]);

  // Filter Kelas
  const filteredClasses = isWali
    ? (allClassesResult?.filter((cls: any) => cls.homeroom_teacher?.id === supervisorId && cls.major?.id === selectedMajorId) || [])
    : classes;

  const showClassesPagination = !isWali;

  // ==========================================
  //  MAJOR FORM SUBMISSIONS (MODAL ACTION)
  // ==========================================
  const handleOpenMajorCreate = () => {
    setDetailMajor(null);
    setEditingMajorId(null);
    setIsMajorModalOpen(true);
  };

  const handleOpenMajorEdit = (major: any) => {
    setDetailMajor(major);
    setEditingMajorId(major.id);
    setIsMajorModalOpen(true);
  };

  const handleOpenMajorDetail = (major: any) => {
    setDetailMajor(major);
    setIsDetailModalOpen(true);
  };


  const [isDeletingMajor, setIsDeletingMajor] = useState(false);
  const [isDeletingClass, setIsDeletingClass] = useState(false);
  const isDeletingMajorRef = useRef(false);
  const isDeletingClassRef = useRef(false);

  const handleDeleteMajorClick = (major: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Jurusan",
      message: `Apakah Anda yakin ingin menghapus jurusan '${major.name}'? Seluruh data kelas, siswa, dan penempatan PKL yang bernaung di bawah jurusan ini akan terdampak.`,
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingMajorRef.current) return;
        isDeletingMajorRef.current = true;
        setIsDeletingMajor(true);
        try {
          await api.delete(`/v1/school/majors/${major.id}`);
          showToast("Jurusan Dihapus", `Jurusan '${major.name}' berhasil dihapus.`, "success");
          fetchMajors();
          fetchStaticDependencies();
          if (selectedMajorId === major.id) {
            setSelectedMajorId(null);
          }
        } catch (err: any) {
          console.error("Gagal menghapus jurusan:", err);
          showToast("Gagal Menghapus", err.response?.data?.message || "Terjadi kesalahan saat menghapus data.", "error");
        } finally {
          isDeletingMajorRef.current = false;
          setIsDeletingMajor(false);
          closeAlert();
        }
      }
    });
  };

  const handleDeleteClassClick = (targetClass: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Kelas",
      message: `Apakah Anda yakin ingin menghapus kelas '${targetClass.name}'? Tindakan ini dapat memengaruhi data keanggotaan dan jurnal harian siswa aktif di kelas tersebut.`,
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingClassRef.current) return;
        isDeletingClassRef.current = true;
        setIsDeletingClass(true);
        try {
          await api.delete(`/v1/school/classes/${targetClass.id}`);
          showToast("Kelas Dihapus", `Kelas '${targetClass.name}' berhasil dihapus.`, "success");
          fetchClasses();
          fetchStaticDependencies();
        } catch (err: any) {
          console.error("Gagal menghapus kelas:", err);
          showToast("Gagal Menghapus", err.response?.data?.message || "Terjadi kesalahan saat menghapus data.", "error");
        } finally {
          isDeletingClassRef.current = false;
          setIsDeletingClass(false);
          closeAlert();
        }
      }
    });
  };

  // Dynamic calculations
  const totalMajors = isWali 
    ? (homeroomClassMajorId ? 1 : 0) 
    : (isKaprog ? allMajors.filter((m: any) => m.head_of_major?.id === supervisorId).length : allMajors.length);

  const totalClasses = isWali
    ? (homeroomClass ? 1 : 0)
    : (isKaprog 
        ? allClassesResult?.filter((c: any) => c.major?.id === selectedMajorId).length || 0 
        : allClassesResult?.length || 0);

  const selectedMajor = allMajors.find((m: any) => m.id === selectedMajorId);

  const formatJoinedDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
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
        showCancel={alertConfig.showCancel}
        onConfirm={alertConfig.onConfirm}
        onClose={closeAlert}
      />
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <BookOpen size={24} className="text-zinc-500 shrink-0" />
            Setup Jurusan & Kelas
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Kelola program keahlian (jurusan) sekolah beserta kelas terkait.
          </p>
        </div>
      </div>

      {/* Stat Cards (Dua Kolom) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Total Jurusan"
          value={`${totalMajors} Jurusan`}
          icon={Layers}
        />
        <StatCard
          title="Total Kelas"
          value={`${totalClasses} Kelas`}
          icon={GraduationCap}
        />
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-700">
          <Info className="shrink-0 mt-0.5" size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ========================================================
          SPLIT LAYOUT (SIDE-BY-SIDE JURUSAN & KELAS)
         ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* PANEL KIRI: DAFTAR JURUSAN (Lg: 6 columns) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex flex-col gap-4 bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider flex items-center gap-1.5">
              <Layers size={16} className="text-zinc-500" />
              1. Jurusan
            </h3>
            {canCreate && (
              <Button
                variant="solid"
                size="md"
                onClick={handleOpenMajorCreate}
                className="flex items-center gap-1.5 shrink-0"
              >
                <PlusCircle size={13} />
                Tambah
              </Button>
            )}
          </div>

          <SearchInput
            placeholder="Cari kode/nama jurusan..."
            value={majorsSearch}
            onChange={setMajorsSearch}
            disabled={isWali || isKaprog}
          />
          </div>

          <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
            {isMajorsLoading && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
                <RefreshCw size={20} className="text-zinc-500 animate-spin" />
              </div>
            )}

            <div className={`overflow-x-auto transition duration-250 ${isMajorsLoading ? "blur-[1.5px]" : ""}`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16 text-center">Kode</TableHead>
                    <TableHead>Nama Jurusan</TableHead>
                    <TableHead>Kepala Jurusan</TableHead>
                    <TableHead className="text-right w-24">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMajors.length === 0 && !isMajorsLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-10 text-center text-zinc-400 italic text-sm">
                        Belum ada data jurusan.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredMajors.map((major: any) => {
                      const isSelected = selectedMajorId === major.id;
                      return (
                        <TableRow 
                          key={major.id}
                          onClick={() => {
                            setSelectedMajorId(major.id);
                            setClassesPage(1);
                          }}
                          className={`cursor-pointer transition duration-150 group select-none ${
                            isSelected 
                              ? "bg-zinc-100 hover:bg-zinc-200/50 border-l-4 border-zinc-950 font-medium" 
                              : "hover:bg-zinc-50/50"
                          }`}
                        >
                          <TableCell className="font-mono text-center font-bold">
                            <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-bold uppercase tracking-wider ${
                              isSelected ? "bg-zinc-950 text-white" : "bg-zinc-100 text-zinc-800"
                            }`}>
                              {major.code}
                            </span>
                          </TableCell>
                          <TableCell className="font-bold text-zinc-900 group-hover:text-zinc-950">
                            <span className="truncate max-w-30 block font-semibold" title={major.name}>
                              {major.name}
                            </span>
                          </TableCell>
                          <TableCell className="text-zinc-700 text-sm">
                            {major.head_of_major ? (
                              <span className="font-medium truncate max-w-25 block" title={major.head_of_major.full_name}>
                                {major.head_of_major.full_name}
                              </span>
                            ) : (
                              <span className="text-xs text-zinc-400 italic font-medium">Belum ada</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right w-24" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-end items-center gap-1.5">
                              <button
                                onClick={() => handleOpenMajorDetail(major)}
                                className="p-1 rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-950 transition cursor-pointer"
                                title="Lihat detail jurusan"
                              >
                                <Eye size={12} />
                              </button>
                                <>
                                  {canUpdate && (
                                    <button
                                      onClick={() => handleOpenMajorEdit(major)}
                                      className="p-1 rounded text-zinc-400 hover:bg-zinc-200 hover:text-zinc-950 transition cursor-pointer"
                                      title="Edit program keahlian"
                                    >
                                      <Edit2 size={12} />
                                    </button>
                                  )}
                                  {canDelete && (
                                    <button
                                      onClick={() => handleDeleteMajorClick(major)}
                                      className="p-1 rounded hover:bg-red-100 bg-red-50 text-red-600 hover:border-red-600 border border-transparent transition cursor-pointer"
                                      title="Hapus jurusan"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  )}
                                </>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {showMajorsPagination && (
              <TablePagination
                current_page={majorsPagination.current_page}
                last_page={majorsPagination.last_page}
                total={majorsPagination.total}
                per_page={majorsPagination.per_page}
                dataCount={filteredMajors.length}
                onPageChange={(page) => setMajorsPage(page)}
                isLoading={isMajorsLoading}
              />
            )}
          </div>
        </div>

        {/* PANEL KANAN: DAFTAR KELAS DI JURUSAN TERPILIH (Lg: 6 columns) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex flex-col gap-4 bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
          
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider flex items-center gap-1.5 min-w-0">
              <GraduationCap size={16} className="text-zinc-500 shrink-0" />
              <span className="truncate">
                2. Kelas: {selectedMajor ? `${selectedMajor.name} (${selectedMajor.code})` : "-"}
              </span>
            </h3>
            {canCreate && selectedMajorId !== null && (
              <Button
                variant="solid"
                size="md"
                onClick={() => router.push("/dashboard/major-class/class/create")}
                className="flex items-center gap-1.5 shrink-0"
              >
                <PlusCircle size={13} />
                Tambah Kelas
              </Button>
            )}
          </div>

          <SearchInput
            placeholder="Cari kelas..."
            value={classesSearch}
            onChange={setClassesSearch}
            disabled={selectedMajorId === null || isWali}
          />
          </div>

          <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
            {isClassesLoading && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
                <RefreshCw size={20} className="text-zinc-500 animate-spin" />
              </div>
            )}

            <div className={`overflow-x-auto transition duration-250 ${isClassesLoading ? "blur-[1.5px]" : ""}`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16 text-center">Tingkat</TableHead>
                    <TableHead>Nama Kelas</TableHead>
                    <TableHead>Wali Kelas</TableHead>
                    <TableHead className="text-right w-24">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedMajorId === null ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-14 text-center text-zinc-400 italic text-sm">
                        Silakan pilih jurusan pada tabel di samping kiri.
                      </TableCell>
                    </TableRow>
                  ) : filteredClasses.length === 0 && !isClassesLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-14 text-center text-zinc-400 italic text-sm">
                        <div className="flex flex-col items-center justify-center space-y-1.5">
                          <Info size={22} className="text-zinc-300" />
                          <span>Belum ada kelompok kelas untuk jurusan ini.</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredClasses.map((cls: any) => {
                      return (
                        <TableRow key={cls.id}>
                          <TableCell className="text-center font-bold text-zinc-950 text-sm">
                            Kls {cls.level}
                          </TableCell>
                          <TableCell className="font-bold text-zinc-900 text-sm">
                            {cls.name}
                          </TableCell>
                          <TableCell className="text-zinc-700 text-sm">
                            {cls.homeroom_teacher ? (
                              <div>
                                <span className="font-bold block text-zinc-950">{cls.homeroom_teacher.full_name}</span>
                                {cls.homeroom_teacher.employee_number && (
                                  <span className="text-xs text-zinc-400 font-mono">NIP. {cls.homeroom_teacher.employee_number}</span>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-zinc-400 italic font-medium">Belum ditunjuk</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right w-24">
                            <div className="flex justify-end items-center gap-1.5">
                              <button
                                onClick={() => router.push(`/dashboard/major-class/class/${cls.id}`)}
                                className="p-1 rounded text-zinc-400 hover:bg-zinc-200 hover:text-zinc-950 transition cursor-pointer"
                                title="Lihat detail & daftar siswa kelas"
                              >
                                <Eye size={12} />
                              </button>
                                <>
                                  {canUpdate && (
                                    <button
                                      onClick={() => router.push(`/dashboard/major-class/class/${cls.id}/edit`)}
                                      className="p-1 rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-950 transition cursor-pointer"
                                      title="Edit kelas"
                                    >
                                      <Edit2 size={12} />
                                    </button>
                                  )}
                                  {canDelete && (
                                    <button
                                      onClick={() => handleDeleteClassClick(cls)}
                                      className="p-1 rounded hover:bg-red-100 bg-red-50 text-red-600 hover:border-red-600 border border-transparent transition cursor-pointer"
                                      title="Hapus kelas"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  )}
                                </>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {showClassesPagination && (
              <TablePagination
                current_page={classesPagination.current_page}
                last_page={classesPagination.last_page}
                total={classesPagination.total}
                per_page={classesPagination.per_page}
                dataCount={filteredClasses.length}
                onPageChange={(page) => setClassesPage(page)}
                isLoading={isClassesLoading}
              />
            )}
          </div>
        </div>

      </div>

            <MajorDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        detailMajor={detailMajor}
      />

      <MajorFormModal
        isOpen={isMajorModalOpen}
        onClose={() => setIsMajorModalOpen(false)}
        initialData={detailMajor}
        supervisors={supervisors}
        onSuccess={() => {
          fetchMajors();
          fetchStaticDependencies();
        }}
        showToast={showToast}
      />

      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
