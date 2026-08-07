"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PermissionGate from "@/components/auth/PermissionGate";
import { MajorDetailModal } from "./_components/MajorDetailModal";

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import { MajorsTable, ClassesTable } from "./_components/MajorsClassesTables";
import { Major, ClassModel } from "@/types";
import { usePagination, useModalState, useAlertModal } from "@/hooks";
import { TablePagination } from "@/components/ui/Table";
import { BookOpen, Layers, GraduationCap, PlusCircle } from "lucide-react";
import { useMajorsQuery, useClassesQuery } from "@/hooks/queries/useMajorClassQueries";
import { useDeleteMajorMutation, useDeleteClassMutation } from "@/hooks/mutations/useMajorClassMutations";

export default function MajorClassPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Selection State: ID Jurusan yang sedang diklik/dipilih
  const [selectedMajorId, setSelectedMajorId] = useState<number | null>(null);

  // States using custom usePagination hooks
  const {
    currentPage: majorsPage,
    perPage: majorsPerPage,
    total: majorsTotal,
    lastPage: majorsLastPage,
    goToPage: setMajorsPage,
    setPerPage: setMajorsPerPage,
    setPaginationMeta: setMajorsPaginationMeta,
  } = usePagination();

  const {
    currentPage: classesPage,
    perPage: classesPerPage,
    total: classesTotal,
    lastPage: classesLastPage,
    goToPage: setClassesPage,
    setPerPage: setClassesPerPage,
    setPaginationMeta: setClassesPaginationMeta,
  } = usePagination();

  const [majorsSearch, setMajorsSearch] = useState("");
  const [classesSearch, setClassesSearch] = useState("");
  const majorsDebouncedSearch = useDebounce(majorsSearch, 400);
  const classesDebouncedSearch = useDebounce(classesSearch, 400);

  // Modal State untuk Detail Jurusan
  const {
    isOpen: isDetailModalOpen,
    selectedData: detailMajor,
    openView: handleOpenMajorDetail,
    closeModal: handleCloseMajorDetail,
  } = useModalState<Major>();

  // Alert Modal Hook
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  // Reset to page 1 on search change
  useEffect(() => {
    setMajorsPage(1);
  }, [majorsDebouncedSearch, setMajorsPage]);

  useEffect(() => {
    setClassesPage(1);
  }, [classesDebouncedSearch, setClassesPage]);

  const canRead = hasPermission("classes:read");
  const canCreate = hasPermission("classes:create");
  const canUpdate = hasPermission("classes:update");
  const canDelete = hasPermission("classes:delete");

  // Sinkronisasi judul header
  useEffect(() => {
    setHeaderTitle("Data Akademik > Kelola Jurusan & Kelas");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // TanStack Queries & Mutations
  const majorsQueryParams = useMemo(() => {
    const p: Record<string, unknown> = { page: majorsPage, per_page: majorsPerPage };
    if (majorsDebouncedSearch.trim()) p.search = majorsDebouncedSearch.trim();
    return p;
  }, [majorsPage, majorsPerPage, majorsDebouncedSearch]);

  const classesQueryParams = useMemo(() => {
    const p: Record<string, unknown> = { page: classesPage, per_page: classesPerPage };
    if (classesDebouncedSearch.trim()) p.search = classesDebouncedSearch.trim();
    if (selectedMajorId) p.major_id = selectedMajorId;
    return p;
  }, [classesPage, classesPerPage, classesDebouncedSearch, selectedMajorId]);

  const { data: majorsQueryResult, isLoading: isMajorsLoading } = useMajorsQuery(majorsQueryParams, canRead);
  const { data: classesQueryResult, isLoading: isClassesLoading } = useClassesQuery(classesQueryParams);

  const deleteMajorMutation = useDeleteMajorMutation();
  const deleteClassMutation = useDeleteClassMutation();

  const filteredMajors = majorsQueryResult?.data || [];
  const filteredClasses = classesQueryResult?.data || [];

  useEffect(() => {
    if (majorsQueryResult?.meta) {
      setMajorsPaginationMeta(majorsQueryResult.meta);
    }
  }, [majorsQueryResult, setMajorsPaginationMeta]);

  useEffect(() => {
    if (classesQueryResult?.meta) {
      setClassesPaginationMeta(classesQueryResult.meta);
    }
  }, [classesQueryResult, setClassesPaginationMeta]);

  // Auto-select ID jurusan pertama jika belum ada yang terpilih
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

  const handleOpenMajorCreate = () => {
    router.push("/dashboard/majors-classes/create");
  };

  const handleOpenMajorEdit = (major: Major) => {
    router.push(`/dashboard/majors-classes/${major.id}/edit`);
  };

  const handleDeleteMajorClick = (major: Major) => {
    showAlert({
      title: "Hapus Jurusan",
      message: `Apakah Anda yakin ingin menghapus jurusan '${major.name}'? Seluruh data kelas, siswa, dan penempatan PKL yang bernaung di bawah jurusan ini akan terdampak.`,
      variant: "danger",
      confirmText: "Hapus Jurusan",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteMajorMutation.mutateAsync(major.id);
          if (selectedMajorId === major.id) {
            setSelectedMajorId(null);
          }
        } catch {
          // Handled by TanStack Query & Axios Interceptor
        } finally {
          closeAlert();
        }
      },
    });
  };

  const handleDeleteClassClick = (targetClass: ClassModel) => {
    showAlert({
      title: "Hapus Kelas",
      message: `Apakah Anda yakin ingin menghapus kelas '${targetClass.name}'? Tindakan ini dapat memengaruhi data keanggotaan dan jurnal harian siswa aktif di kelas tersebut.`,
      variant: "danger",
      confirmText: "Hapus Kelas",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteClassMutation.mutateAsync(targetClass.id);
        } catch {
          // Handled by TanStack Query & Axios Interceptor
        } finally {
          closeAlert();
        }
      },
    });
  };

  const selectedMajor = filteredMajors.find((m: Major) => m.id === selectedMajorId);

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
          isLoading={deleteMajorMutation.isPending || deleteClassMutation.isPending}
        />

        {/* Header Halaman */}
        <PageHeader
          title="Setup Jurusan & Kelas"
          subtitle="Kelola program keahlian (jurusan) sekolah beserta kelas terkait."
          icon={BookOpen}
        />

        {/* Stat Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard title="Total Jurusan" value={`${majorsTotal} Jurusan`} icon={Layers} />
          <StatCard title="Total Kelas" value={`${classesTotal} Kelas`} icon={GraduationCap} />
        </div>

        {/* SPLIT LAYOUT (SIDE-BY-SIDE JURUSAN & KELAS) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* PANEL KIRI: DAFTAR JURUSAN */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-col gap-4 bg-white border border-border p-4 rounded-lg shadow-2xs">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-sm font-bold text-navy uppercase tracking-wider flex items-center gap-1.5">
                  <Layers size={16} className="text-text-muted" />
                  1. Jurusan
                </h3>
                <PermissionGate canAccess={canCreate}>
                  <Button
                    variant="solid"
                    size="md"
                    onClick={handleOpenMajorCreate}
                    className="flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <PlusCircle size={13} />
                    Tambah Jurusan
                  </Button>
                </PermissionGate>
              </div>

              <SearchInput
                placeholder="Cari kode/nama jurusan..."
                value={majorsSearch}
                onChange={setMajorsSearch}
              />
            </div>

            <div className="overflow-hidden border border-border rounded-lg bg-white shadow-2xs relative">
              <MajorsTable
                majors={filteredMajors}
                allClassesList={filteredClasses}
                isLoading={isMajorsLoading}
                canUpdate={canUpdate}
                canDelete={canDelete}
                selectedMajorId={selectedMajorId}
                onSelectMajor={(id) => setSelectedMajorId(id)}
                onEdit={handleOpenMajorEdit}
                onDelete={handleDeleteMajorClick}
                onDetail={handleOpenMajorDetail}
              />

              <TablePagination
                current_page={majorsPage}
                last_page={majorsLastPage}
                total={majorsTotal}
                per_page={majorsPerPage}
                dataCount={filteredMajors.length}
                onPageChange={(page) => setMajorsPage(page)}
                onPerPageChange={setMajorsPerPage}
                isLoading={isMajorsLoading}
              />
            </div>
          </div>

          {/* PANEL KANAN: DAFTAR KELAS DI JURUSAN TERPILIH */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-col gap-4 bg-white border border-border p-4 rounded-lg shadow-2xs">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-sm font-bold text-navy uppercase tracking-wider flex items-center gap-1.5 min-w-0">
                  <GraduationCap size={16} className="text-text-muted shrink-0" />
                  <span className="truncate">
                    2. Kelas: {selectedMajor ? `${selectedMajor.name} (${selectedMajor.code})` : "-"}
                  </span>
                </h3>
                <PermissionGate canAccess={canCreate && selectedMajorId !== null}>
                  <Button
                    variant="solid"
                    size="md"
                    disabled={selectedMajorId === null}
                    onClick={() => router.push("/dashboard/majors-classes/class/create")}
                    className="flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <PlusCircle size={13} />
                    Tambah Kelas
                  </Button>
                </PermissionGate>
              </div>

              <SearchInput
                placeholder="Cari kelas..."
                value={classesSearch}
                onChange={setClassesSearch}
                disabled={selectedMajorId === null}
              />
            </div>

            <div className="overflow-hidden border border-border rounded-lg bg-white shadow-2xs relative">
              <ClassesTable
                classesList={filteredClasses}
                isLoading={isClassesLoading}
                canUpdate={canUpdate}
                canDelete={canDelete}
                onEdit={(cls) => router.push(`/dashboard/majors-classes/class/${cls.id}/edit`)}
                onDelete={handleDeleteClassClick}
                onDetail={(cls) => router.push(`/dashboard/majors-classes/class/${cls.id}`)}
              />

              <TablePagination
                current_page={classesPage}
                last_page={classesLastPage}
                total={classesTotal}
                per_page={classesPerPage}
                dataCount={filteredClasses.length}
                onPageChange={(page) => setClassesPage(page)}
                onPerPageChange={setClassesPerPage}
                isLoading={isClassesLoading}
              />
            </div>
          </div>
        </div>

        <MajorDetailModal
          isOpen={isDetailModalOpen}
          onClose={handleCloseMajorDetail}
          detailMajor={detailMajor}
        />
      </div>
    </PermissionGate>
  );
}
