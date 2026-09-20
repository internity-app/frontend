"use client";

import { useEffect, useState, useMemo, use } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PermissionGate from "@/components/auth/PermissionGate";
import { usePagination } from "@/hooks";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Badge from "@/components/ui/Badge";
import { Student, QueryParams } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import { GraduationCap, RefreshCw, Info, User, Mail, Phone } from "lucide-react";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { useClassDetailQuery } from '@/hooks/queries/school/classesQueries';
import { useStudentsQuery } from '@/hooks/queries/school/studentsQueries';

export default function ClassDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const classId = resolvedParams.id;

  const { hasPermission } = useAuthStore();
  const router = useRouter();

  // Search and Pagination States for Students Table using usePagination
  const { currentPage: studentsPage, perPage, setPerPage, setPaginationMeta, goToPage: setStudentsPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [studentsSearch, setStudentsSearch] = useState("");
  const [studentsStatus, setStudentsStatus] = useState("Active");
  const studentsDebouncedSearch = useDebounce(studentsSearch, 400);

  // Reset to page 1 on search change
  useEffect(() => {
    setStudentsPage(1);
  }, [studentsDebouncedSearch, studentsStatus, setStudentsPage]);

  const canRead = hasPermission("classes:read");


  // 1. TanStack Query for Class Detail
  const { data: targetClass, isLoading: isClassLoading } = useClassDetailQuery(classId);

  // 2. Query Params for Students List
  const studentsQueryParams = useMemo(() => {
    const p: QueryParams = { page: studentsPage, per_page: perPage, class_id: classId };
    if (studentsDebouncedSearch.trim()) p.search = studentsDebouncedSearch.trim();
    if (studentsStatus) p.status = studentsStatus;
    return p;
  }, [studentsPage, perPage, classId, studentsDebouncedSearch, studentsStatus]);

  // 3. TanStack Query for Class Students using standardized useStudentsQuery
  const { data: classStudentsResult, isLoading: isStudentsLoading } = useStudentsQuery(studentsQueryParams);

  const studentsList = classStudentsResult?.data || [];

  useEffect(() => {
    if (classStudentsResult?.meta) {
      setPaginationMeta(classStudentsResult.meta);
    }
  }, [classStudentsResult, setPaginationMeta]);

  if (isClassLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-slate-500">
        <RefreshCw size={24} className="text-teal-internity animate-spin" />
        <span className="text-xs font-medium">Memuat rincian kelas...</span>
      </div>
    );
  }

  if (!targetClass) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <p className="text-slate-500 font-semibold text-xs">Kelas tidak ditemukan atau telah dihapus.</p>
        <Button variant="outline" onClick={() => router.push("/dashboard/school/majors-classes")}>
          Kembali ke Setup Kelas
        </Button>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard/school/majors-classes">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        {/* Subpage Header */}
        <SubpageHeader
          title={`Detail Rombel Kelas: ${targetClass.name}`}
          subtitle={`Informasi jurusan penampung, wali kelas, serta daftar seluruh siswa terdaftar di ${targetClass.name}.`}
          backUrl="/dashboard/school/majors-classes"
          icon={GraduationCap}
        />

        {/* Info Ringkas Rombel Kelas */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Tingkat & Kelompok Kelas</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-lg font-bold text-navy-internity">{targetClass.name}</span>
              <Badge variant="neutral">Tingkat {String(targetClass.level || "-")}</Badge>
            </div>
          </div>

          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Jurusan Penampung</span>
            <span className="text-sm font-bold text-teal-internity mt-1 block">
              {targetClass.major?.name ? `${targetClass.major.name} (${targetClass.major.code || "-"})` : "-"}
            </span>
          </div>

          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Wali Kelas / Guru Pembimbing</span>
            <span className="text-sm font-bold text-navy-internity mt-1 block">
              {targetClass.homeroom_teacher?.full_name || "-"}
            </span>
          </div>
        </div>

        {/* Tabel Daftar Siswa di Kelas Ini */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden space-y-4 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider flex items-center gap-2">
              <User size={16} className="text-teal-internity" />
              Daftar Siswa Terdaftar ({classStudentsResult?.meta.total || studentsList.length})
            </h3>
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <div className="w-full sm:w-48">
                <Select
                  options={[
                    { value: "", label: "Semua Status" },
                    { value: "Active", label: "Aktif (Active)" },
                    { value: "Alumni", label: "Lulus (Alumni)" },
                    { value: "Inactive", label: "Tidak Aktif (Inactive)" }
                  ]}
                  value={studentsStatus}
                  onChange={(e) => setStudentsStatus(e.target.value)}
                />
              </div>
              <div className="w-full sm:w-64">
                <SearchInput
                  placeholder="Cari siswa di kelas ini..."
                  value={studentsSearch}
                  onChange={setStudentsSearch}
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <Table>
              <TableHeader className="w-auto">
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead className="w-auto">NIS</TableHead>
                  <TableHead className="w-auto">Nama Siswa</TableHead>
                  <TableHead className="w-auto">Kontak Telepon</TableHead>
                  <TableHead className="w-auto">Email</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isStudentsLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-slate-500 text-xs font-semibold">
                      Memuat daftar siswa...
                    </TableCell>
                  </TableRow>
                ) : studentsList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-slate-500 text-xs italic">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Info size={24} className="text-slate-500/50" />
                        <span>Belum ada siswa terdaftar pada Rombel Kelas {targetClass.name}.</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  studentsList.map((student: Student, idx: number) => (
                    <TableRow key={student.id}>
                      <TableCell className="text-center font-mono text-xs text-slate-500 font-medium">
                        {(studentsPage - 1) * perPage + idx + 1}
                      </TableCell>
                      <TableCell className="font-mono font-bold text-xs text-navy-internity">
                        {student.student_number || "-"}
                      </TableCell>
                      <TableCell className="font-bold text-navy-internity text-xs">
                        {student.full_name || student.user?.full_name || "-"}
                      </TableCell>
                      <TableCell className="text-xs text-navy-internity font-mono">
                        <div className="flex items-center gap-1.5">
                          <Phone size={12} className="text-teal-internity" />
                          {student.phone_number || student.user?.phone_number || "-"}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-navy-internity font-mono">
                        <div className="flex items-center gap-1.5">
                          <Mail size={12} className="text-slate-500" />
                          {student.email || student.user?.email || "-"}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={student.status === "Active" ? "success" : student.status === "Alumni" ? "info" : "neutral"}>
                          {student.status === "Active" ? "Aktif" : student.status === "Alumni" ? "Alumni" : student.status === "Inactive" ? "Tidak Aktif" : student.status || "Unknown"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <TablePagination
            current_page={studentsPage}
            last_page={classStudentsResult?.meta.last_page || 1}
            total={classStudentsResult?.meta.total || studentsList.length}
            per_page={perPage}
            dataCount={studentsList.length}
            onPageChange={setStudentsPage}
            onPerPageChange={setPerPage}
            isLoading={isStudentsLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
