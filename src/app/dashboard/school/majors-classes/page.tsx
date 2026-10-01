 
"use client";
import dynamic from "next/dynamic";

import { useEffect, useState, useMemo } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PermissionGate from "@/components/auth/PermissionGate";
const MajorDetailModal = dynamic(() => import("./_components/MajorDetailModal").then(mod => mod.MajorDetailModal), { ssr: false });

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import { MajorsTable, ClassesTable } from "./_components/MajorsClassesTables";
import { Major, ClassModel, QueryParams } from "@/types";
import { usePagination, useModalState, useAlertModal } from "@/hooks";
import { TablePagination } from "@/components/ui/Table";
import { BookOpen, Layers, GraduationCap,  Save } from "lucide-react";
import { useMajorsQuery } from '@/hooks/queries/school/majorsQueries';
import { useClassesQuery } from '@/hooks/queries/school/classesQueries';
import { useDeleteMajorMutation } from '@/hooks/mutations/school/majorsMutations';
import { useDeleteClassMutation } from '@/hooks/mutations/school/classesMutations';

export default function MajorClassPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const [selectedMajorId, setSelectedMajorId] = useState<number | null>(null);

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

  const {
    isOpen: isDetailModalOpen,
    selectedData: detailMajorId,
    openView: handleOpenMajorDetail,
    closeModal: handleCloseMajorDetail,
  } = useModalState<number>();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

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

  const majorsQueryParams = useMemo(() => {
    const p: QueryParams = { page: majorsPage, per_page: majorsPerPage };
    if (majorsDebouncedSearch.trim()) p.search = majorsDebouncedSearch.trim();
    return p;
  }, [majorsPage, majorsPerPage, majorsDebouncedSearch]);

  const { data: majorsQueryResult, isLoading: isMajorsLoading } = useMajorsQuery(majorsQueryParams, canRead);
  const filteredMajors = useMemo(() => majorsQueryResult?.data || [], [majorsQueryResult?.data]);

  const activeMajorId = useMemo(() => {
    if (!filteredMajors.length) return null;
    if (selectedMajorId && filteredMajors.some((m) => m.id === selectedMajorId)) {
      return selectedMajorId;
    }
    return filteredMajors[0].id;
  }, [filteredMajors, selectedMajorId]);

  const classesQueryParams = useMemo(() => {
    const p: QueryParams = { page: classesPage, per_page: classesPerPage };
    if (classesDebouncedSearch.trim()) p.search = classesDebouncedSearch.trim();
    if (activeMajorId) p.major_id = activeMajorId;
    return p;
  }, [classesPage, classesPerPage, classesDebouncedSearch, activeMajorId]);

  const { data: classesQueryResult, isLoading: isClassesLoading } = useClassesQuery(classesQueryParams);
  const filteredClasses = useMemo(() => classesQueryResult?.data || [], [classesQueryResult?.data]);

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

  const deleteMajorMutation = useDeleteMajorMutation();
  const deleteClassMutation = useDeleteClassMutation();

  const handleOpenMajorCreate = () => {
    router.push("/dashboard/school/majors-classes/create");
  };

  const handleOpenMajorEdit = (major: Major) => {
    router.push(`/dashboard/school/majors-classes/${major.id}/edit`);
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

        <PageHeader
          title="Setup Jurusan & Kelas"
          subtitle="Kelola program keahlian (jurusan) sekolah beserta kelas terkait."
          icon={BookOpen}
        />

        

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider flex items-center gap-1.5">
                <Layers size={16} className="text-slate-500" />
                1. Jurusan
              </h3>
              <PermissionGate canAccess={canCreate}>
                <Button
                  variant="teal-internity"
                  onClick={handleOpenMajorCreate}
                  className="flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Save size={14} />
                  Tambah Jurusan
                </Button>
              </PermissionGate>
            </div>

            <FilterContainer
              hasActiveFilters={Boolean(majorsSearch)}
              onReset={() => setMajorsSearch("")}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                <div className="sm:col-span-2">
                  <SearchInput
                    placeholder="Cari kode/nama jurusan..."
                    value={majorsSearch}
                    onChange={setMajorsSearch}
                  />
                </div>
              </div>
            </FilterContainer>

            <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
              <MajorsTable
                majors={filteredMajors}
                isLoading={isMajorsLoading}
                canUpdate={canUpdate}
                canDelete={canDelete}
                selectedMajorId={selectedMajorId}
                onSelectMajor={(id) => setSelectedMajorId(id)}
                onEdit={handleOpenMajorEdit}
                onDelete={handleDeleteMajorClick}
                onDetail={(major) => handleOpenMajorDetail(major.id)}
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

          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider flex items-center gap-1.5 min-w-0">
                <GraduationCap size={16} className="text-slate-500 shrink-0" />
                <span className="truncate">
                  2. Kelas: {selectedMajor ? `${selectedMajor.name} (${selectedMajor.code})` : "-"}
                </span>
              </h3>
              <PermissionGate canAccess={canCreate && selectedMajorId !== null}>
                <Button
                  variant="teal-internity"
                  disabled={selectedMajorId === null}
                  onClick={() => router.push("/dashboard/school/majors-classes/class/create")}
                  className="flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Save size={14} />
                  Tambah Kelas
                </Button>
              </PermissionGate>
            </div>

            <FilterContainer
              hasActiveFilters={Boolean(classesSearch)}
              onReset={() => setClassesSearch("")}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                <div className="sm:col-span-2">
                  <SearchInput
                    placeholder="Cari kelas..."
                    value={classesSearch}
                    onChange={setClassesSearch}
                    disabled={selectedMajorId === null}
                  />
                </div>
              </div>
            </FilterContainer>

            <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
              <ClassesTable
                classesList={filteredClasses}
                isLoading={isClassesLoading}
                canUpdate={canUpdate}
                canDelete={canDelete}
                onEdit={(cls) => router.push(`/dashboard/school/majors-classes/class/${cls.id}/edit`)}
                onDelete={handleDeleteClassClick}
                onDetail={(cls) => router.push(`/dashboard/school/majors-classes/class/${cls.id}`)}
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
          majorId={detailMajorId}
        />
      </div>
    </PermissionGate>
  );
}

