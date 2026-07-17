"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import AlertModal from "@/components/ui/AlertModal";
import Select from "@/components/ui/Select";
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
  Search, 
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
  const queryClient = useQueryClient();

  // Selection State: Menyimpan ID Jurusan yang sedang diklik/dipilih
  const [selectedMajorId, setSelectedMajorId] = useState<number | null>(null);

  // ==========================================
  //  Jurusan Page & Filter States
  // ==========================================
  const [majorsPage, setMajorsPage] = useState(1);
  const [majorsSearch, setMajorsSearch] = useState("");
  const [majorsDebouncedSearch, setMajorsDebouncedSearch] = useState("");

  // Modal States untuk Jurusan (Create/Edit)
  const [isMajorModalOpen, setIsMajorModalOpen] = useState(false);
  const [editingMajorId, setEditingMajorId] = useState<number | null>(null);
  const [majorCode, setMajorCode] = useState("");
  const [majorName, setMajorName] = useState("");
  const [majorDescription, setMajorDescription] = useState("");
  const [majorHeadId, setMajorHeadId] = useState("");
  const [isMajorsSaving, setIsMajorsSaving] = useState(false);

  // Modal State untuk Detail Jurusan
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [detailMajor, setDetailMajor] = useState<any>(null);

  // ==========================================
  //  Kelas Page & Filter States
  // ==========================================
  const [classesPage, setClassesPage] = useState(1);
  const [classesSearch, setClassesSearch] = useState("");
  const [classesDebouncedSearch, setClassesDebouncedSearch] = useState("");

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

  // Debouncing search inputs
  useEffect(() => {
    const handler = setTimeout(() => {
      setMajorsDebouncedSearch(majorsSearch);
      setMajorsPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [majorsSearch]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setClassesDebouncedSearch(classesSearch);
      setClassesPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [classesSearch]);

  // Cek otorisasi baca halaman
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("classes:read");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sinkronisasi judul header
  useEffect(() => {
    setHeaderTitle("Setup Jurusan & Kelas");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const closeAlert = () => {
    setAlertConfig(prev => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  TANSTACK QUERY INTEGRATION (SERVER STATE)
  // ==========================================

  // 1. Query Data Jurusan (Paginated + Searched)
  const { 
    data: majorsResult = { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } }, 
    isLoading: isMajorsLoading 
  } = useQuery({
    queryKey: ["majors", majorsDebouncedSearch, majorsPage],
    queryFn: async () => {
      setErrorMsg("");
      const params: any = {
        page: majorsPage,
        per_page: 10
      };
      if (majorsDebouncedSearch.trim()) {
        params.search = majorsDebouncedSearch.trim();
      }
      const res = await api.get("/v1/school/majors", { params });
      return {
        data: res.data.data || [],
        pagination: {
          current_page: res.data.current_page || 1,
          last_page: res.data.last_page || 1,
          total: res.data.total || 0,
          per_page: res.data.per_page || 10
        }
      };
    },
    enabled: !authLoading
  });

  const majors = majorsResult.data;
  const majorsPagination = majorsResult.pagination;

  // 2. Query Data Kelas (Paginated + Searched + Filtered by selectedMajorId)
  const { 
    data: classesResult = { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } }, 
    isLoading: isClassesLoading 
  } = useQuery({
    queryKey: ["classes", selectedMajorId, classesDebouncedSearch, classesPage],
    queryFn: async () => {
      if (selectedMajorId === null) {
        return { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } };
      }
      setErrorMsg("");
      const params: any = {
        page: classesPage,
        per_page: 10,
        major_id: selectedMajorId
      };
      if (classesDebouncedSearch.trim()) {
        params.search = classesDebouncedSearch.trim();
      }
      const res = await api.get("/v1/school/classes", { params });
      return {
        data: res.data.data || [],
        pagination: {
          current_page: res.data.current_page || 1,
          last_page: res.data.last_page || 1,
          total: res.data.total || 0,
          per_page: res.data.per_page || 10
        }
      };
    },
    enabled: !authLoading && selectedMajorId !== null
  });

  const classes = classesResult.data;
  const classesPagination = classesResult.pagination;

  // 3. Query All Supervisors (pembimbing sekolah) for dropdown (flat list)
  const { data: supervisors = [] } = useQuery({
    queryKey: ["allSupervisors"],
    queryFn: async () => {
      const res = await api.get("/v1/school/supervisors", {
        params: { per_page: 100 }
      });
      return res.data.data || [];
    },
    enabled: !authLoading
  });

  // 4. Query All Majors (untuk dropdown/flat list dan stats total)
  const { data: allMajors = [] } = useQuery({
    queryKey: ["allMajors"],
    queryFn: async () => {
      const res = await api.get("/v1/school/majors", {
        params: { per_page: 100 }
      });
      return res.data.data || [];
    },
    enabled: !authLoading
  });

  // 5. Query All Classes (untuk kalkulasi total kelas global secara akurat dan filter Wali Kelas)
  const { data: allClassesResult = { data: [] } } = useQuery({
    queryKey: ["allClassesGlobal"],
    queryFn: async () => {
      const res = await api.get("/v1/school/classes", {
        params: { per_page: 1000 }
      });
      return res.data || { data: [] };
    },
    enabled: !authLoading
  });

  // ==========================================
  //  ROLE BASED FILTERING & AUTO-SELECTION
  // ==========================================
  const currentSupervisor = supervisors?.find((s: any) => s.user_id === user?.id);
  const supervisorId = currentSupervisor?.id;

  // Cari kelas wali dari daftar kelas global
  const homeroomClass = allClassesResult.data?.find((cls: any) => cls.homeroom_teacher?.id === supervisorId);
  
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
    ? (allClassesResult.data?.filter((cls: any) => cls.homeroom_teacher?.id === supervisorId && cls.major?.id === selectedMajorId) || [])
    : classes;

  const showClassesPagination = !isWali;

  // ==========================================
  //  MAJOR FORM SUBMISSIONS (MODAL ACTION)
  // ==========================================
  const handleOpenMajorCreate = () => {
    setEditingMajorId(null);
    setMajorCode("");
    setMajorName("");
    setMajorDescription("");
    setMajorHeadId("");
    setIsMajorModalOpen(true);
  };

  const handleOpenMajorEdit = (major: any) => {
    setEditingMajorId(major.id);
    setMajorCode(major.code);
    setMajorName(major.name);
    setMajorDescription(major.description || "");
    setMajorHeadId(major.head_of_major?.id ? String(major.head_of_major.id) : "");
    setIsMajorModalOpen(true);
  };

  const handleOpenMajorDetail = (major: any) => {
    setDetailMajor(major);
    setIsDetailModalOpen(true);
  };

  const handleSubmitMajorForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!majorCode.trim()) {
      showToast("Kode Wajib", "Silakan masukkan kode jurusan (e.g. RPL).", "error");
      return;
    }
    if (!majorName.trim()) {
      showToast("Nama Wajib", "Silakan masukkan nama jurusan.", "error");
      return;
    }

    setIsMajorsSaving(true);
    try {
      const payload = {
        code: majorCode.trim().toUpperCase(),
        name: majorName.trim(),
        description: majorDescription.trim() || null,
        head_of_major_id: majorHeadId ? parseInt(majorHeadId) : null
      };

      if (editingMajorId) {
        await api.put(`/v1/school/majors/${editingMajorId}`, payload);
        showToast("Jurusan Diperbarui", `Jurusan '${majorName}' berhasil disimpan.`, "success");
      } else {
        await api.post("/v1/school/majors", payload);
        showToast("Jurusan Dibuat", `Jurusan baru '${majorName}' berhasil dibuat.`, "success");
      }

      setIsMajorModalOpen(false);
      setMajorCode("");
      setMajorName("");
      setMajorDescription("");
      setMajorHeadId("");
      setEditingMajorId(null);

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ["majors"] });
      queryClient.invalidateQueries({ queryKey: ["allMajors"] });
    } catch (err: any) {
      console.error("Gagal menyimpan jurusan:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat menyimpan data.");
      showToast("Gagal Menyimpan", errorText, "error");
    } finally {
      setIsMajorsSaving(false);
    }
  };

  const handleDeleteMajorClick = (major: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Jurusan",
      message: `Apakah Anda yakin ingin menghapus jurusan '${major.name}'? Seluruh data kelas, siswa, dan penempatan PKL yang bernaung di bawah jurusan ini akan terdampak.`,
      showCancel: true,
      onConfirm: async () => {
        try {
          await api.delete(`/v1/school/majors/${major.id}`);
          showToast("Jurusan Dihapus", `Jurusan '${major.name}' berhasil dihapus.`, "success");
          queryClient.invalidateQueries({ queryKey: ["majors"] });
          queryClient.invalidateQueries({ queryKey: ["allMajors"] });
          if (selectedMajorId === major.id) {
            setSelectedMajorId(null);
          }
        } catch (err: any) {
          console.error("Gagal menghapus jurusan:", err);
          showToast("Gagal Menghapus", err.response?.data?.message || "Terjadi kesalahan saat menghapus data.", "error");
        } finally {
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
        try {
          await api.delete(`/v1/school/classes/${targetClass.id}`);
          showToast("Kelas Dihapus", `Kelas '${targetClass.name}' berhasil dihapus.`, "success");
          queryClient.invalidateQueries({ queryKey: ["classes"] });
          queryClient.invalidateQueries({ queryKey: ["allClassesGlobal"] });
        } catch (err: any) {
          console.error("Gagal menghapus kelas:", err);
          showToast("Gagal Menghapus", err.response?.data?.message || "Terjadi kesalahan saat menghapus data.", "error");
        } finally {
          closeAlert();
        }
      }
    });
  };

  const hasWriteAccess = hasRole("Super Admin") || hasPermission("classes:create");
  const canCreate = hasRole("Super Admin") || hasPermission("classes:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("classes:update");
  const canDelete = hasRole("Super Admin") || hasPermission("classes:delete");

  // Dynamic calculations
  const totalMajors = isWali 
    ? (homeroomClassMajorId ? 1 : 0) 
    : (isKaprog ? allMajors.filter((m: any) => m.head_of_major?.id === supervisorId).length : allMajors.length);

  const totalClasses = isWali
    ? (homeroomClass ? 1 : 0)
    : (isKaprog 
        ? allClassesResult.data?.filter((c: any) => c.major?.id === selectedMajorId).length || 0 
        : allClassesResult.data?.length || 0);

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

      {/* Title Header */}
      <div className="space-y-1">
        <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
          <BookOpen size={22} className="text-zinc-500" />
          Setup Jurusan & Kelas
        </h1>
        <p className="text-sm md:text-base text-zinc-500">
          Kelola program keahlian (jurusan) sekolah beserta kelas terkait.
        </p>
      </div>

      {/* Stat Cards (Dua Kolom) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 bg-white p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-sm font-semibold text-zinc-500 uppercase tracking-wider block">
              Total Jurusan
            </span>
            <p className="text-xl md:text-2xl font-extrabold text-zinc-950 truncate max-w-[200px]">
              {totalMajors} Jurusan
            </p>
            <span className="text-sm text-zinc-400 font-medium">Program keahlian terdaftar</span>
          </div>
          <div className="rounded-md bg-zinc-50 border border-zinc-100 p-3 text-zinc-950">
            <Layers size={22} />
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-sm font-semibold text-zinc-500 uppercase tracking-wider block">
              Total Kelas
            </span>
            <p className="text-xl md:text-2xl font-extrabold text-zinc-950 truncate max-w-[200px]">
              {totalClasses} Kelas
            </p>
            <span className="text-sm text-zinc-400 block">Jumlah kelompok kelas global</span>
          </div>
          <div className="rounded-md bg-zinc-50 border border-zinc-100 p-3 text-zinc-950">
            <GraduationCap size={22} />
          </div>
        </div>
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
        <div className="lg:col-span-6 rounded-lg border border-zinc-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider flex items-center gap-1.5">
              <Layers size={16} className="text-zinc-500" />
              1. Jurusan
            </h3>
            {canCreate && (
              <Button
                variant="solid"
                size="sm"
                onClick={handleOpenMajorCreate}
                className="flex items-center gap-1.5 shrink-0"
              >
                <PlusCircle size={13} />
                Tambah
              </Button>
            )}
          </div>

          <div className="relative">
            <input
              type="text"
              placeholder="Cari kode/nama jurusan..."
              value={majorsSearch}
              onChange={(e) => setMajorsSearch(e.target.value)}
              className="w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 py-1.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
              disabled={isWali || isKaprog}
            />
            <Search className="absolute left-3 top-2.5 text-zinc-400" size={12} />
          </div>

          <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white relative">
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
                            <span className="truncate max-w-[120px] block font-semibold" title={major.name}>
                              {major.name}
                            </span>
                          </TableCell>
                          <TableCell className="text-zinc-700 text-sm">
                            {major.head_of_major ? (
                              <span className="font-medium truncate max-w-[100px] block" title={major.head_of_major.full_name}>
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
                              {(canUpdate || canDelete) && (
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
                                      className="p-1 rounded text-zinc-400 hover:bg-red-100 bg-red-50 text-red-600 hover:border-red-600 border border-transparent transition cursor-pointer"
                                      title="Hapus jurusan"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  )}
                                </>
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
        <div className="lg:col-span-6 rounded-lg border border-zinc-200 bg-white p-5 shadow-sm space-y-4">
          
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
                size="sm"
                onClick={() => router.push("/dashboard/major-class/class/create")}
                className="flex items-center gap-1.5 shrink-0"
              >
                <PlusCircle size={13} />
                Tambah Kelas
              </Button>
            )}
          </div>

          <div className="relative">
            <input
              type="text"
              placeholder="Cari kelas..."
              value={classesSearch}
              onChange={(e) => setClassesSearch(e.target.value)}
              className="w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 py-1.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
              disabled={selectedMajorId === null || isWali}
            />
            <Search className="absolute left-3 top-2.5 text-zinc-400" size={12} />
          </div>

          <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white relative">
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
                              {(canUpdate || canDelete) && (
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
                                      className="p-1 rounded text-zinc-400 hover:bg-red-100 bg-red-50 text-red-600 hover:border-red-600 border border-transparent transition cursor-pointer"
                                      title="Hapus kelas"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  )}
                                </>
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

      {/* ========================================================
          MODAL DETAIL JURUSAN
         ======================================================== */}
      {isDetailModalOpen && detailMajor && (
        <div 
          onClick={() => setIsDetailModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
          >
            
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
              <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
                <Layers size={18} className="text-zinc-500" />
                Detail Program Keahlian
              </h3>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">Kode Jurusan</span>
                <p className="text-base font-mono font-bold text-zinc-900 bg-zinc-50 border border-zinc-200 px-2 py-1 rounded inline-block">
                  {detailMajor.code}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">Nama Program Keahlian</span>
                <p className="text-base font-bold text-zinc-900 leading-normal">
                  {detailMajor.name}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">Kepala Jurusan</span>
                {detailMajor.head_of_major ? (
                  <div className="bg-zinc-50 border border-zinc-100 p-3 rounded-lg flex flex-col">
                    <span className="text-sm font-bold text-zinc-950">{detailMajor.head_of_major.full_name}</span>
                    {detailMajor.head_of_major.employee_number && (
                      <span className="text-xs text-zinc-500 font-mono mt-0.5">NIP. {detailMajor.head_of_major.employee_number}</span>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-zinc-400 italic">Belum ada Kepala Jurusan yang ditunjuk.</p>
                )}
              </div>

              <div className="space-y-1 border-t border-zinc-100 pt-3">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">Deskripsi</span>
                <p className="text-sm text-zinc-700 leading-relaxed">
                  {detailMajor.description || "Tidak ada deskripsi penjelas untuk program keahlian ini."}
                </p>
              </div>

              <div className="space-y-1 border-t border-zinc-100 pt-3">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">Tanggal Ditambahkan</span>
                <p className="text-sm font-mono text-zinc-600">
                  {formatJoinedDate(detailMajor.created_at)}
                </p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-zinc-100 bg-zinc-50 flex justify-end">
              <Button
                type="button"
                variant="solid"
                onClick={() => setIsDetailModalOpen(false)}
              >
                Tutup Detail
              </Button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================
          JURUSAN FORM MODAL (CREATE/EDIT)
         ======================================================== */}
      {isMajorModalOpen && (
        <div 
          onClick={() => setIsMajorModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
          >
            
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
              <h3 className="text-base md:text-lg font-bold text-zinc-950">
                {editingMajorId ? "Edit Program Keahlian" : "Tambah Program Keahlian"}
              </h3>
              <button
                onClick={() => setIsMajorModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitMajorForm}>
              <div className="p-6 space-y-4">
                
                <Input
                  label="Kode Program Keahlian"
                  required
                  id="major_code_modal"
                  value={majorCode}
                  onChange={(e) => setMajorCode(e.target.value)}
                  placeholder="Contoh: RPL, TKJ, MM"
                />

                <Input
                  label="Nama Program Keahlian"
                  required
                  id="major_name_modal"
                  value={majorName}
                  onChange={(e) => setMajorName(e.target.value)}
                  placeholder="Contoh: Rekayasa Perangkat Lunak"
                />

                <Input
                  label="Deskripsi Jurusan"
                  id="major_description_modal"
                  value={majorDescription}
                  onChange={(e) => setMajorDescription(e.target.value)}
                  placeholder="Deskripsi singkat mengenai program keahlian..."
                />

                <Select
                  label="Kepala Jurusan"
                  id="major_head_modal"
                  value={majorHeadId}
                  onChange={(e) => setMajorHeadId(e.target.value)}
                  options={[
                    { value: "", label: "-- Pilih Kepala Jurusan --" },
                    ...supervisors.map((s: any) => ({
                      value: String(s.id),
                      label: s.employee_number 
                        ? `${s.full_name} (${s.employee_number})` 
                        : s.full_name
                    }))
                  ]}
                />

              </div>

              <div className="px-6 py-4 border-t border-zinc-100 bg-zinc-50 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsMajorModalOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={isMajorsSaving}
                  isLoading={isMajorsSaving}
                  className="flex items-center gap-1.5"
                >
                  <Save size={14} />
                  Simpan
                </Button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
