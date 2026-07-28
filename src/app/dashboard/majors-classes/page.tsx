"use client";

import React, { useEffect, useState, useRef } from "react";
import { getErrorMessage } from "@/lib/utils";
import { academicService, userService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PermissionGate from "@/components/auth/PermissionGate";
import { MajorDetailModal } from "./_components/MajorDetailModal";
import { MajorCreateModal } from "./_components/MajorCreateModal";
import { MajorEditModal } from "./_components/MajorEditModal";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import { toast } from "@/lib/toast";
import { MajorsTable, ClassesTable } from "./_components/MajorsClassesTables";
import { Major, ClassModel, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState } from "@/hooks";
import { TablePagination } from "@/components/ui/Table";
import {  BookOpen,  Layers,  GraduationCap,  Info, PlusCircle,} from "lucide-react";

export default function MajorClassPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Selection State: Menyimpan ID Jurusan yang sedang diklik/dipilih
  const [selectedMajorId, setSelectedMajorId] = useState<number | null>(null);

  // States using custom hooks
  const { currentPage: majorsPage, perPage: majorsPerPage, setPerPage: setMajorsPerPage, goToPage: setMajorsPage, setPaginationMeta: setMajorsPaginationMeta } = usePagination();
  const { currentPage: classesPage, perPage: classesPerPage, setPerPage: setClassesPerPage, goToPage: setClassesPage, setPaginationMeta: setClassesPaginationMeta } = usePagination();
  const [majorsSearch, setMajorsSearch] = useState("");
  const [classesSearch, setClassesSearch] = useState("");
  const majorsDebouncedSearch = useDebounce(majorsSearch, 400);
  const classesDebouncedSearch = useDebounce(classesSearch, 400);

  // Modal States untuk Jurusan (Create/Edit) using custom useModalState hook
  const [isMajorModalOpen, setIsMajorModalOpen] = useState(false);
  const [editingMajorId, setEditingMajorId] = useState<number | null>(null);

  // Modal State untuk Detail Jurusan using custom useModalState hook
  const { isOpen: isDetailModalOpen, selectedData: detailMajor, setSelectedData: setDetailMajor, setIsOpen: setIsDetailModalOpen } = useModalState<Major>();

  // General States
  const [errorMsg, setErrorMsg] = useState("");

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

  // Sinkronisasi judul header
  useEffect(() => {
    setHeaderTitle("Data Akademik > Kelola Jurusan & Kelas");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        toast.success(msg);
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const closeAlert = () => {
    setAlertConfig(prev => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  MANUAL FETCHING SYSTEM
  // ==========================================
  const [majorsResult, setMajorsResult] = useState<{ data: Major[]; pagination: PaginatedMeta }>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE } });
  const [isMajorsLoading, setIsMajorsLoading] = useState(true);

  const [classesResult, setClassesResult] = useState<{ data: ClassModel[]; pagination: PaginatedMeta }>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE } });
  const [isClassesLoading, setIsClassesLoading] = useState(false);

  const [supervisors, setSupervisors] = useState<Record<string, unknown>[]>([]);
  const [allMajors, setAllMajors] = useState<Major[]>([]);
  const [allClassesResult, setAllClassesResult] = useState<ClassModel[]>([]);

  // 1. Fetch static dependencies on mount
  const fetchStaticDependencies = async () => {
    if (authLoading) return;
    try {
      const [supervisorsRes, allMajorsRes, allClassesRes, usersRes] = await Promise.all([
        academicService.getSupervisors(),
        academicService.getMajors({ per_page: DEFAULT_PAGE_SIZE }),
        academicService.getClasses({ per_page: DEFAULT_PAGE_SIZE }),
        userService.getUsers()
      ]);
      const usersData = usersRes.data?.data || [];
      const mappedSupervisors = (supervisorsRes.data?.data || []).map((s: Record<string, unknown>) => {
        const u = ((usersData as unknown) as Record<string, unknown>[]).find((user) => user.id === s.user_id);
        return { ...s, roles: u?.roles || [] };
      });
      setSupervisors(mappedSupervisors);
      setAllMajors(allMajorsRes.data?.data || []);
      setAllClassesResult(allClassesRes.data?.data || []);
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
      const params: Record<string, unknown> = { page: majorsPage, per_page: majorsPerPage };
      if (majorsDebouncedSearch.trim()) {
        params.search = majorsDebouncedSearch.trim();
      }
      const res = await academicService.getMajors(params);
      const resData = res.data as Record<string, unknown>;
      const fetchedMajors = Array.isArray(resData?.data) ? resData.data : (Array.isArray(res.data) ? res.data : []);
      const rawMeta = (resData?.meta || resData || {}) as Record<string, unknown>;
      setMajorsResult({
        data: fetchedMajors as Major[],
        pagination: {
          current_page: Number(rawMeta.current_page || majorsPage),
          last_page: Number(rawMeta.last_page || 1),
          total: Number(rawMeta.total ?? fetchedMajors.length),
          per_page: Number(rawMeta.per_page || majorsPerPage),
        }
      });
    } catch (err: unknown) {
      console.error("Gagal mengambil jurusan:", err);
      toast.error(getErrorMessage(err), "Gagal Mengambil Data");
    } finally {
      setIsMajorsLoading(false);
    }
  };

  useEffect(() => {
    fetchMajors();
  }, [majorsPage, majorsPerPage, majorsDebouncedSearch, authLoading]);

  // 3. Fetch classes paginated/searched
  const fetchClasses = async () => {
    if (authLoading) return;
    try {
      setIsClassesLoading(true);
      const params: Record<string, unknown> = { page: classesPage, per_page: classesPerPage };
      if (classesDebouncedSearch.trim()) {
        params.search = classesDebouncedSearch.trim();
      }
      if (selectedMajorId) {
        params.major_id = selectedMajorId;
      }
      const res = await academicService.getClasses(params);
      const resData = res.data as Record<string, unknown>;
      const fetchedData = Array.isArray(resData?.data) ? (resData.data as ClassModel[]) : (Array.isArray(res.data) ? (res.data as ClassModel[]) : []);
      const meta = (resData?.meta || { current_page: classesPage, last_page: 1, total: fetchedData.length, per_page: classesPerPage, from: 1, to: fetchedData.length }) as PaginatedMeta;
      setClassesResult({ data: fetchedData, pagination: meta });
      setClassesPaginationMeta(meta);
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsClassesLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, [selectedMajorId, classesPage, classesPerPage, classesDebouncedSearch, authLoading]);

  const majors = majorsResult.data;
  const majorsPagination = majorsResult.pagination;

  const classes = classesResult.data;
  const classesPagination = classesResult.pagination;

  // ==========================================
  //  ROLE BASED FILTERING & AUTO-SELECTION
  // ==========================================
  const currentSupervisor = supervisors?.find((s: Record<string, unknown>) => s.user_id === user?.id);
  const supervisorId = currentSupervisor?.id;

  // Cari kelas wali dari daftar kelas global
  const homeroomClass = allClassesResult?.find((cls: ClassModel) => cls.homeroom_teacher ? (cls.homeroom_teacher as Record<string, unknown>).id === supervisorId : false);
  
  const filteredMajors = majors;
  const showMajorsPagination = true;

  // Auto-select ID pertama saat data jurusan selesai dimuat
  useEffect(() => {
    if (filteredMajors && filteredMajors.length > 0) {
      const exists = filteredMajors.some((m: Major) => m.id === selectedMajorId);
      if (!exists || selectedMajorId === null) {
        setSelectedMajorId(filteredMajors[0].id);
      }
    } else {
      setSelectedMajorId(null);
    }
  }, [filteredMajors, selectedMajorId]);

  const filteredClasses = classes;
  const showClassesPagination = true;

  // ==========================================
  //  MAJOR FORM SUBMISSIONS (MODAL ACTION)
  // ==========================================
  const handleOpenMajorCreate = () => {
    setDetailMajor(null);
    setEditingMajorId(null);
    setIsMajorModalOpen(true);
  };

  const handleOpenMajorEdit = (major: Major) => {
    setDetailMajor(major);
    setEditingMajorId(major.id);
    setIsMajorModalOpen(true);
  };

  const handleOpenMajorDetail = (major: Major) => {
    setDetailMajor(major);
    setIsDetailModalOpen(true);
  };


  const [isDeletingMajor, setIsDeletingMajor] = useState(false);
  const [isDeletingClass, setIsDeletingClass] = useState(false);
  const isDeletingMajorRef = useRef(false);
  const isDeletingClassRef = useRef(false);

  const handleDeleteMajorClick = (major: Major) => {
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
          await academicService.deleteMajor(major.id);
          toast.success(`Jurusan '${major.name}' berhasil dihapus.`);
          fetchMajors();
          fetchStaticDependencies();
          if (selectedMajorId === major.id) {
            setSelectedMajorId(null);
          }
        } catch (err: unknown) {
          console.error("Gagal menghapus jurusan:", err);
          const axiosErr = err as { response?: { data?: { message?: string } } };
          toast.error(axiosErr.response?.data?.message || "Terjadi kesalahan saat menghapus data.");
        } finally {
          isDeletingMajorRef.current = false;
          setIsDeletingMajor(false);
          closeAlert();
        }
      }
    });
  };

  const handleDeleteClassClick = (targetClass: ClassModel) => {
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
          await academicService.deleteClass(targetClass.id);
          toast.success(`Kelas '${targetClass.name}' berhasil dihapus.`);
          fetchClasses();
          fetchStaticDependencies();
        } catch (err: unknown) {
          console.error("Gagal menghapus kelas:", err);
          const axiosErr = err as { response?: { data?: { message?: string } } };
          toast.error(axiosErr.response?.data?.message || "Terjadi kesalahan saat menghapus data.");
        } finally {
          isDeletingClassRef.current = false;
          setIsDeletingClass(false);
          closeAlert();
        }
      }
    });
  };

  const totalMajors = allMajors.length;
  const totalClasses = allClassesResult?.length || 0;

  const selectedMajor = allMajors.find((m: Major) => m.id === selectedMajorId);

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
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
    <div className="space-y-6 animate-in fade-in duration-200">
      
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type="warning"
        showCancel={alertConfig.showCancel}
        onConfirm={alertConfig.onConfirm}
        onClose={closeAlert}
      />
      {/* Header Halaman */}
      <PageHeader
        title="Setup Jurusan & Kelas"
        subtitle="Kelola program keahlian (jurusan) sekolah beserta kelas terkait."
        icon={BookOpen}
      />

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
          />
          </div>

          <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
            <MajorsTable
              majors={filteredMajors}
              allClassesList={allClassesResult}
              isLoading={isMajorsLoading}
              canUpdate={canUpdate}
              canDelete={canDelete}
              selectedMajorId={selectedMajorId}
              onSelectMajor={(id) => setSelectedMajorId(id)}
              onEdit={handleOpenMajorEdit}
              onDelete={handleDeleteMajorClick}
              onDetail={handleOpenMajorDetail}
            />

            {showMajorsPagination && (
              <TablePagination
                current_page={majorsPagination.current_page}
                last_page={majorsPagination.last_page}
                total={majorsPagination.total}
                per_page={majorsPagination.per_page}
                dataCount={filteredMajors.length}
                onPageChange={(page) => setMajorsPage(page)}
                onPerPageChange={setMajorsPerPage}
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
                onClick={() => router.push("/dashboard/majors-classes/class/create")}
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
            disabled={selectedMajorId === null}
          />
          </div>

          <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
            <ClassesTable
              classesList={filteredClasses}
              isLoading={isClassesLoading}
              canUpdate={canUpdate}
              canDelete={canDelete}
              onEdit={(cls) => router.push(`/dashboard/majors-classes/class/${cls.id}/edit`)}
              onDelete={handleDeleteClassClick}
              onDetail={(cls) => router.push(`/dashboard/majors-classes/class/${cls.id}`)}
            />

            {showClassesPagination && (
              <TablePagination
                current_page={classesPagination.current_page}
                last_page={classesPagination.last_page}
                total={classesPagination.total}
                per_page={classesPagination.per_page}
                dataCount={filteredClasses.length}
                onPageChange={(page) => setClassesPage(page)}
                onPerPageChange={setClassesPerPage}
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

      <MajorCreateModal
        isOpen={isMajorModalOpen && !detailMajor}
        onClose={() => setIsMajorModalOpen(false)}
        supervisors={supervisors}
        onSuccess={() => {
          fetchMajors();
          fetchStaticDependencies();
        }}
      />

      <MajorEditModal
        isOpen={isMajorModalOpen && !!detailMajor}
        onClose={() => {
          setIsMajorModalOpen(false);
          setDetailMajor(null);
        }}
        initialData={detailMajor}
        supervisors={supervisors}
        onSuccess={() => {
          fetchMajors();
          fetchStaticDependencies();
        }}
      />
    </div>
    </PermissionGate>
  );
}
