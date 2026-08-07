"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PermissionGate from "@/components/auth/PermissionGate";
import { usePagination } from "@/hooks";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Badge from "@/components/ui/Badge";
import { academicService } from "@/services";
import { Student, QueryParams } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import { GraduationCap, RefreshCw, Info, User, Mail, Phone } from "lucide-react";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { useClassDetailQuery } from "@/hooks/queries/useMajorClassQueries";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";

export default function ClassDetailPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const classId = params.id as string;

  // Search and Pagination States for Students Table using usePagination
  const { currentPage: studentsPage, perPage, setPerPage, setPaginationMeta, goToPage: setStudentsPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [studentsSearch, setStudentsSearch] = useState("");
  const studentsDebouncedSearch = useDebounce(studentsSearch, 400);

  // Reset to page 1 on search change
  useEffect(() => {
    setStudentsPage(1);
  }, [studentsDebouncedSearch, setStudentsPage]);

  const canRead = hasPermission("classes:read");

  // Set page header title
  useEffect(() => {
    setHeaderTitle("Jurusan & Kelas > Detail Kelas");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // 1. TanStack Query for Class Detail
  const { data: targetClass, isLoading: isClassLoading } = useClassDetailQuery(classId);

  // 2. TanStack Query for Students in Class
  const studentQueryParams = useMemo(() => {
    const p: QueryParams = { page: studentsPage, per_page: perPage, class_id: classId };
    if (studentsDebouncedSearch.trim()) p.search = studentsDebouncedSearch.trim();
    return p;
  }, [studentsPage, perPage, classId, studentsDebouncedSearch]);

  const { data: studentsQueryResult, isLoading: isStudentsLoading } = useQuery({
    queryKey: queryKeys.students(studentQueryParams),
    queryFn: async () => {
      const res = await academicService.getStudents(studentQueryParams);
      const resObj = res.data as Record<string, unknown>;
      const dataList = Array.isArray(resObj?.data) ? (resObj.data as Student[]) : (Array.isArray(res.data) ? (res.data as Student[]) : []);
      const metaObj = (resObj?.meta || resObj || {}) as Record<string, unknown>;
      return {
        data: dataList,
        meta: {
          current_page: Number(metaObj.current_page || studentsPage),
          last_page: Number(metaObj.last_page || 1),
          total: Number(metaObj.total ?? dataList.length),
          per_page: Number(metaObj.per_page || perPage),
          from: Number(metaObj.from || 1),
          to: Number(metaObj.to || dataList.length),
        },
      };
    },
    enabled: Boolean(classId) && canRead,
  });

  const studentsList = studentsQueryResult?.data || [];

  useEffect(() => {
    if (studentsQueryResult?.meta) {
      setPaginationMeta(studentsQueryResult.meta);
    }
  }, [studentsQueryResult, setPaginationMeta]);

  if (isClassLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-text-muted">
        <RefreshCw size={24} className="text-teal animate-spin" />
        <span className="text-xs font-medium">Memuat data detail kelas...</span>
      </div>
    );
  }

  if (!targetClass) {
    return (
      <div className="rounded-lg border border-danger/30 bg-danger/10 p-6 text-center max-w-lg mx-auto mt-10 text-danger">
        <Info size={36} className="mx-auto mb-3 text-danger" />
        <h3 className="text-base font-bold">Kelas Tidak Ditemukan</h3>
        <p className="text-xs text-danger font-medium leading-relaxed mt-1.5">
          Gagal mengambil rincian data kelas dari server atau kelas ini tidak terdaftar dalam sistem.
        </p>
        <Button
          variant="outline"
          onClick={() => router.push("/dashboard/majors-classes")}
          className="mt-4 cursor-pointer"
        >
          Kembali ke Setup
        </Button>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        {/* Header bar */}
        <SubpageHeader
          title={`Detail Kelas: ${targetClass.name}`}
          subtitle="Informasi wali kelas, program keahlian, beserta daftar siswa terdaftar."
          backUrl="/dashboard/majors-classes"
          icon={GraduationCap}
        />

        {/* Rincian Kelas Card */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Info Ringkas (4 Kolom) */}
          <div className="md:col-span-4 rounded-lg border border-border bg-white p-5 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-navy uppercase tracking-wider flex items-center gap-2">
              <Info size={16} className="text-text-muted shrink-0" />
              Rincian Akademik
            </h3>

            <div className="space-y-3.5 divide-y divide-border">
              <div className="space-y-1 pt-1.5">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Nama Kelas</span>
                <span className="text-base font-extrabold text-navy block">{targetClass.name}</span>
              </div>

              <div className="space-y-1 pt-3">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Tingkat Pendidikan</span>
                <Badge variant="neutral">
                  <span className="font-mono font-semibold text-xs">Kelas {targetClass.level}</span>
                </Badge>
              </div>

              <div className="space-y-1 pt-3">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Program Keahlian (Jurusan)</span>
                {targetClass.major ? (
                  <div>
                    <span className="text-xs font-mono rounded bg-bg border border-border px-1.5 py-0.5 font-semibold text-navy uppercase tracking-wide inline-block">
                      {targetClass.major.code}
                    </span>
                    <span className="text-sm text-navy font-bold block mt-1">{targetClass.major.name}</span>
                  </div>
                ) : (
                  <span className="text-xs text-text-muted italic">Belum terpetakan</span>
                )}
              </div>

              <div className="space-y-1 pt-3">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Wali Kelas</span>
                {targetClass.homeroom_teacher ? (
                  <div className="bg-bg border border-border p-3 rounded-lg flex flex-col space-y-0.5">
                    <span className="text-sm font-bold text-navy">{targetClass.homeroom_teacher.full_name || "-"}</span>
                    {targetClass.homeroom_teacher.employee_number && (
                      <span className="text-xs text-text-muted font-mono">NIP. {targetClass.homeroom_teacher.employee_number}</span>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-text-muted italic font-medium">Belum ada Wali Kelas ditunjuk</span>
                )}
              </div>
            </div>
          </div>

          {/* Tabel Siswa (8 Kolom) */}
          <div className="md:col-span-8 rounded-lg border border-border bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-sm font-bold text-navy uppercase tracking-wider flex items-center gap-1.5">
                <User size={16} className="text-text-muted" />
                Daftar Siswa Kelas
              </h3>

              <div className="w-full sm:w-64">
                <SearchInput
                  placeholder="Cari nama/NIS..."
                  value={studentsSearch}
                  onChange={setStudentsSearch}
                />
              </div>
            </div>

            <div className="overflow-hidden border border-border rounded-lg bg-white relative">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-center w-12">No</TableHead>
                    <TableHead>NIS</TableHead>
                    <TableHead>Nama Siswa</TableHead>
                    <TableHead>Kontak</TableHead>
                    <TableHead className="text-center w-24">Status PKL</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isStudentsLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-text-muted text-xs font-semibold">
                        Memuat data siswa kelas...
                      </TableCell>
                    </TableRow>
                  ) : studentsList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-16 text-center text-text-muted italic">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <User size={28} className="text-text-muted/60" />
                          <span>Tidak ada siswa terdaftar di kelas ini.</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    studentsList.map((student: Student, index: number) => {
                      const rowNumber = index + 1 + (studentsPage - 1) * perPage;
                      return (
                        <TableRow key={student.id}>
                          <TableCell className="text-center w-12 font-mono font-medium text-text-muted text-xs">
                            {rowNumber}
                          </TableCell>
                          <TableCell className="font-mono text-navy font-bold text-xs">
                            {student.student_number || "-"}
                          </TableCell>
                          <TableCell className="font-bold text-navy text-xs">
                            {student.full_name}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-0.5 text-xs text-text-muted">
                              {student.email && (
                                <div className="flex items-center gap-1.5">
                                  <Mail size={12} className="text-text-muted shrink-0" />
                                  <span className="font-mono">{student.email}</span>
                                </div>
                              )}
                              {student.phone_number && (
                                <div className="flex items-center gap-1.5">
                                  <Phone size={12} className="text-text-muted shrink-0" />
                                  <span className="font-mono">{student.phone_number}</span>
                                </div>
                              )}
                              {!student.email && !student.phone_number && <span>-</span>}
                            </div>
                          </TableCell>
                          <TableCell className="text-center w-24">
                            {student.status === "placed" || student.status === "pkl" ? (
                              <Badge variant="success">
                                <span className="font-bold text-xs">Aktif PKL</span>
                              </Badge>
                            ) : (
                              <Badge variant="warning">
                                <span className="font-bold text-xs">Belum PKL</span>
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>

              <TablePagination
                current_page={studentsPage}
                last_page={studentsQueryResult?.meta?.last_page || 1}
                total={studentsQueryResult?.meta?.total || 0}
                per_page={perPage}
                dataCount={studentsList.length}
                onPageChange={setStudentsPage}
                onPerPageChange={setPerPage}
                isLoading={isStudentsLoading}
              />
            </div>
          </div>
        </div>
      </div>
    </PermissionGate>
  );
}
