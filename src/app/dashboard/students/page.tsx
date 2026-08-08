"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Users, Plus, Upload } from "lucide-react";
import { queryKeys } from "@/constants/queryKeys";

import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { usePagination, useDebounce, useAlertModal, useModalState } from "@/hooks";
import { Student, QueryParams, Major, ClassModel } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";

import StudentTableComponent from "./_components/StudentTableComponent";
import ImportStudentModal from "./_components/ImportStudentModal";
import { useStudentsQuery } from "@/hooks/queries/useStudentQueries";
import { useDeleteStudentMutation } from "@/hooks/mutations/useStudentMutations";
import { useQueryClient } from "@tanstack/react-query";
import { useMajorsQuery, useClassesQuery } from "@/hooks/queries/useMajorClassQueries";

export default function StudentManagementPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Manajemen Siswa PKL");
  }, [setHeaderTitle]);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState<string>("");
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  // Pagination hook
  const {
    currentPage,
    perPage,
    total,
    lastPage,
    goToPage,
    setPerPage,
    setPaginationMeta,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  // Reset to page 1 on search or filter change
  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, selectedMajorId, selectedClassId, selectedStatus, goToPage]);

  // Modals
  const importModal = useModalState();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  const canRead = hasPermission("students:read");
  const canCreate = hasPermission("students:create");
  const canImport = hasPermission("students:import");

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (selectedMajorId) p.major_id = selectedMajorId;
    if (selectedClassId) p.class_id = selectedClassId;
    if (selectedStatus) p.status = selectedStatus;
    return p;
  }, [currentPage, perPage, debouncedSearch, selectedMajorId, selectedClassId, selectedStatus]);

  const { data: studentsQueryResult, isLoading } = useStudentsQuery(queryParams);
  const { data: majorsQueryResult } = useMajorsQuery({ per_page: 50 });
  const { data: classesQueryResult } = useClassesQuery({ per_page: 50 });
  const deleteStudentMutation = useDeleteStudentMutation();
  const queryClient = useQueryClient();

  const students = studentsQueryResult?.data || [];
  const majorList: Major[] = majorsQueryResult?.data || [];
  const classList: ClassModel[] = classesQueryResult?.data || [];

  useEffect(() => {
    if (studentsQueryResult?.meta) {
      setPaginationMeta(studentsQueryResult.meta);
    }
  }, [studentsQueryResult, setPaginationMeta]);

  const handleDeleteRequest = (student: Student) => {
    setStudentToDelete(student);
    const name = student.full_name || student.user?.full_name || student.student_number;
    showAlert({
      title: "Konfirmasi Hapus Data Siswa",
      message: `Apakah Anda yakin ingin menghapus data siswa '${name}'? Tindakan ini tidak dapat dibatalkan.`,
      variant: "danger",
      confirmText: "Hapus Siswa",
      showCancel: true,
      onConfirm: async () => {
        if (!student) return;
        try {
          await deleteStudentMutation.mutateAsync(student.id);
        } catch {
          // Handled by TanStack Query & Axios Interceptor
        } finally {
          closeAlert();
          setStudentToDelete(null);
        }
      },
    });
  };

  const handleMajorFilterChange = (val: string) => {
    setSelectedMajorId(val);
    if (val && selectedClassId) {
      const targetClass = classList.find((c) => String(c.id) === selectedClassId);
      const mId = targetClass?.major_id || targetClass?.major?.id;
      if (String(mId) !== val) {
        setSelectedClassId("");
      }
    }
  };

  const majorOptions = [
    { value: "", label: "Semua Jurusan" },
    ...majorList.map((m) => ({ value: String(m.id), label: m.code ? `${m.name} (${m.code})` : m.name })),
  ];

  const filteredClasses = selectedMajorId
    ? classList.filter((c) => String(c.major_id || c.major?.id) === selectedMajorId)
    : classList;

  const classOptions = [
    { value: "", label: selectedMajorId ? "Semua Kelas di Jurusan Ini" : "Semua Kelas" },
    ...filteredClasses.map((c) => ({ value: String(c.id), label: c.name })),
  ];

  const statusOptions = [
    { value: "", label: "Semua Status" },
    { value: "Active", label: "Aktif" },
    { value: "Graduated", label: "Lulus" },
    { value: "Transferred", label: "Pindah" },
    { value: "Dropped", label: "Keluar" },
  ];

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <AlertModal
          isOpen={alertConfig.isOpen}
          onClose={closeAlert}
          onConfirm={alertConfig.onConfirm}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          isLoading={deleteStudentMutation.isPending}
        />

        <PageHeader
          title="Manajemen Siswa PKL"
          subtitle="Kelola data siswa, NISN, jurusan, kelas, wali murid, serta impor massal dari berkas Excel."
          icon={Users}
          action={
            <div className="flex items-center gap-2.5">
              <PermissionGate canAccess={canImport}>
                <Button variant="secondary" size="md" onClick={importModal.openCreate} className="gap-2 shadow-2xs">
                  <Upload size={16} />
                  Impor Excel
                </Button>
              </PermissionGate>
              <PermissionGate canAccess={canCreate}>
                <Link href="/dashboard/students/create">
                  <Button variant="solid" size="md" className="gap-2 shadow-2xs">
                    <Plus size={16} />
                    Tambah Siswa
                  </Button>
                </Link>
              </PermissionGate>
            </div>
          }
        />

        {/* Filters */}
        <div className="bg-white border border-border rounded-lg p-4 shadow-2xs grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput
            placeholder="Cari NIS, Nama Siswa, atau Email..."
            value={searchQuery}
            onChange={setSearchQuery}
          />
          <Select
            options={majorOptions}
            value={selectedMajorId}
            onChange={(e) => handleMajorFilterChange(e.target.value)}
          />
          <Select
            options={classOptions}
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
          />
          <Select
            options={statusOptions}
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          />
        </div>

        {/* Table Container */}
        <div className="bg-white border border-border rounded-lg shadow-2xs overflow-hidden">
          <StudentTableComponent
            students={students}
            isLoading={isLoading}
            onDeleteClick={handleDeleteRequest}
            hasPermission={hasPermission}
          />
          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={students.length}
            onPageChange={goToPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>

        {/* Modal Impor Massal */}
        <ImportStudentModal
          isOpen={importModal.isOpen}
          onClose={importModal.closeModal}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: queryKeys.students() });
            queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
            importModal.closeModal();
          }}
        />
      </div>
    </PermissionGate>
  );
}
