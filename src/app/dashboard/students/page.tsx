"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Users, Plus, Upload } from "lucide-react";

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
import { studentService, academicService } from "@/services";
import { Student, ClassItem, Major } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";

import StudentTableComponent from "./_components/StudentTableComponent";
import ImportStudentModal from "./_components/ImportStudentModal";

export default function StudentManagementPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Manajemen Siswa PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [students, setStudents] = useState<Student[]>([]);
  const [majorList, setMajorList] = useState<Major[]>([]);
  const [classList, setClassList] = useState<ClassItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState<string>("");
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const debouncedSearch = useDebounce(searchQuery, 300);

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

  // Modals
  const {
    isOpen: isImportOpen,
    openCreate: openImportModal,
    closeModal: closeImportModal,
  } = useModalState();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Load Major & Class Dropdown options
  useEffect(() => {
    let isMounted = true;
    const fetchOptions = async () => {
      try {
        const [majorRes, classRes] = await Promise.all([
          academicService.getMajors({ per_page: 20 }),
          academicService.getClasses({ per_page: 10 }),
        ]);
        if (!isMounted) return;
        const majorsData = majorRes.data?.data || majorRes.data || [];
        const classesData = classRes.data?.data || classRes.data || [];
        setMajorList(Array.isArray(majorsData) ? majorsData : []);
        setClassList(Array.isArray(classesData) ? classesData : []);
      } catch (err) {
        console.error("Gagal memuat opsi jurusan & kelas:", err);
      }
    };
    fetchOptions();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch Students list
  const fetchStudents = useCallback(async () => {
    if (authLoading) return;
    try {
      setIsLoading(true);
      const params: Record<string, any> = {
        page: currentPage,
        per_page: perPage,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedStatus) params.status = selectedStatus;

      const res = await studentService.getStudents(params);
      const data = res.data?.data || res.data || [];
      const responseMeta = res.data?.meta;

      const studentList = Array.isArray(data) ? data : [];
      setStudents(studentList);
      const meta = responseMeta || {
        current_page: currentPage,
        last_page: 1,
        total: studentList.length,
        per_page: perPage,
      };
      setPaginationMeta(meta);
    } catch (err) {
      console.error("Gagal memuat data siswa:", err);
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, currentPage, perPage, debouncedSearch, selectedMajorId, selectedClassId, selectedStatus, setPaginationMeta]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleDeleteRequest = (student: Student) => {
    setStudentToDelete(student);
    const name = student.user?.full_name || student.student_number;
    showAlert({
      title: "Konfirmasi Hapus Data Siswa",
      message: `Apakah Anda yakin ingin menghapus siswa ${name}? Tindakan ini tidak dapat dibatalkan.`,
      variant: "danger",
      confirmText: "Hapus Siswa",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!studentToDelete) return;
    try {
      setIsDeleting(true);
      await studentService.deleteStudent(studentToDelete.id);
      closeAlert();
      fetchStudents();
    } catch (err) {
      console.error("Gagal menghapus siswa:", err);
    } finally {
      setIsDeleting(false);
      setStudentToDelete(null);
    }
  };

  const handleMajorFilterChange = (val: string) => {
    setSelectedMajorId(val);
    // Reset class filter if not matching selected major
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
    <PermissionGate permission="students:read">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Manajemen Siswa PKL"
          subtitle="Kelola data siswa, NISN, jurusan, kelas, wali murid, serta impor massal dari berkas Excel."
          icon={Users}
          action={
            <div className="flex items-center gap-2.5">
              <PermissionGate permission="students:import">
                <Button variant="secondary" size="md" onClick={openImportModal} className="gap-2">
                  <Upload size={16} />
                  Impor Excel
                </Button>
              </PermissionGate>
              <PermissionGate permission="students:create">
                <Link href="/dashboard/students/create">
                  <Button variant="solid" size="md" className="gap-2">
                    <Plus size={16} />
                    Tambah Siswa
                  </Button>
                </Link>
              </PermissionGate>
            </div>
          }
        />

        {/* Filters */}
        <div className="bg-white border border-border rounded-lg p-4 shadow-sm grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        <div className="bg-white border border-border rounded-lg shadow-sm overflow-hidden">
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
          isOpen={isImportOpen}
          onClose={closeImportModal}
          onSuccess={fetchStudents}
        />

        {/* Modal Konfirmasi Hapus */}
        <AlertModal
          isOpen={alertConfig.isOpen}
          onClose={closeAlert}
          onConfirm={handleDeleteConfirm}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          isLoading={isDeleting}
        />
      </div>
    </PermissionGate>
  );
}
