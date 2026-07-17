"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Toast from "@/components/ui/Toast";
import Button from "@/components/ui/Button";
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
  ArrowLeft, 
  GraduationCap, 
  RefreshCw, 
  Info, 
  Search, 
  User, 
  Mail, 
  Phone,
  Bookmark
} from "lucide-react";

export default function ClassDetailPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const classId = params.id as string;

  // Search and Pagination States for Students Table
  const [studentsPage, setStudentsPage] = useState(1);
  const [studentsSearch, setStudentsSearch] = useState("");
  const [studentsDebouncedSearch, setStudentsDebouncedSearch] = useState("");

  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setStudentsDebouncedSearch(studentsSearch);
      setStudentsPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [studentsSearch]);

  // Check read access
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("classes:read");
      if (!allowed) {
        router.push("/dashboard/major-class");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Set page header title
  useEffect(() => {
    setHeaderTitle("Detail Kelas");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // ==========================================
  //  TANSTACK QUERY INTEGRATION
  // ==========================================

  // 1. Fetch Class Detail
  const { data: targetClass = null, isLoading: isClassLoading, error: classError } = useQuery({
    queryKey: ["classDetail", classId],
    queryFn: async () => {
      if (!classId) return null;
      const res = await api.get(`/v1/school/classes/${classId}`);
      return res.data || null;
    },
    enabled: !authLoading && !!classId
  });

  // 2. Fetch Students in Class (Filtered by classId + Search + Paginated)
  const { 
    data: studentsResult = { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } }, 
    isLoading: isStudentsLoading 
  } = useQuery({
    queryKey: ["classStudents", classId, studentsDebouncedSearch, studentsPage],
    queryFn: async () => {
      if (!classId) return { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } };
      const params: any = {
        page: studentsPage,
        per_page: 10,
        class_id: classId
      };
      if (studentsDebouncedSearch.trim()) {
        params.search = studentsDebouncedSearch.trim();
      }
      const res = await api.get("/v1/school/students", { params });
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
    enabled: !authLoading && !!classId
  });

  const studentsList = studentsResult.data;
  const pagination = studentsResult.pagination;

  if (authLoading || isClassLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  if (classError || !targetClass) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center max-w-lg mx-auto mt-10">
        <Info size={36} className="text-red-600 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-red-800">Kelas Tidak Ditemukan</h3>
        <p className="text-sm text-red-700 mt-1.5">
          Gagal mengambil rincian data kelas dari server atau kelas ini tidak terdaftar dalam sistem.
        </p>
        <Button
          variant="outline"
          onClick={() => router.push("/dashboard/major-class")}
          className="mt-4"
        >
          Kembali ke Setup
        </Button>
      </div>
    );
  }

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

      {/* Header bar */}
      <div className="flex items-center gap-4 bg-white border border-zinc-200 p-5 rounded-lg shadow-sm">
        <button
          onClick={() => router.push("/dashboard/major-class")}
          className="rounded-md border border-zinc-200 bg-white p-2.5 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
          title="Kembali ke Setup"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="space-y-0.5">
          <h2 className="text-base md:text-xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <GraduationCap size={24} className="text-zinc-500" />
            Detail Kelas: {targetClass.name}
          </h2>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Informasi wali kelas, program keahlian, beserta daftar siswa terdaftar.
          </p>
        </div>
      </div>

      {/* Rincian Kelas Card */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Info Ringkas (4 Kolom) */}
        <div className="md:col-span-4 rounded-lg border border-zinc-200 bg-white p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider flex items-center gap-2">
            <Info size={16} className="text-zinc-500" />
            Rincian Akademik
          </h3>
          
          <div className="space-y-3.5 divide-y divide-zinc-100">
            <div className="space-y-1 pt-1.5">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">Nama Kelas</span>
              <span className="text-base font-extrabold text-zinc-900 block">{targetClass.name}</span>
            </div>

            <div className="space-y-1 pt-3">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">Tingkat Pendidikan</span>
              <span className="inline-flex items-center gap-1 rounded bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-sm font-bold text-zinc-800 uppercase tracking-wide">
                Kelas {targetClass.level}
              </span>
            </div>

            <div className="space-y-1 pt-3">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">Program Keahlian (Jurusan)</span>
              {targetClass.major ? (
                <div>
                  <span className="text-sm font-mono rounded bg-zinc-50 border border-zinc-200 px-1.5 py-0.5 font-semibold text-zinc-800 uppercase tracking-wide inline-block">
                    {targetClass.major.code}
                  </span>
                  <span className="text-sm text-zinc-800 font-bold block mt-1">{targetClass.major.name}</span>
                </div>
              ) : (
                <span className="text-sm text-zinc-400 italic">Belum terpetakan</span>
              )}
            </div>

            <div className="space-y-1 pt-3">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">Wali Kelas</span>
              {targetClass.homeroom_teacher ? (
                <div className="bg-zinc-50 border border-zinc-100 p-3 rounded-lg flex flex-col">
                  <span className="text-sm font-bold text-zinc-950">{targetClass.homeroom_teacher.full_name}</span>
                  {targetClass.homeroom_teacher.employee_number && (
                    <span className="text-xs text-zinc-500 font-mono mt-0.5">NIP. {targetClass.homeroom_teacher.employee_number}</span>
                  )}
                </div>
              ) : (
                <span className="text-sm text-zinc-400 italic font-medium">Belum ada Wali Kelas ditunjuk</span>
              )}
            </div>
          </div>
        </div>

        {/* Tabel Siswa (8 Kolom) */}
        <div className="md:col-span-8 rounded-lg border border-zinc-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider flex items-center gap-1.5">
              <User size={16} className="text-zinc-500" />
              Daftar Siswa Kelas ({pagination.total} Siswa)
            </h3>
            
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Cari nama/NIS..."
                value={studentsSearch}
                onChange={(e) => setStudentsSearch(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 py-1.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
              />
              <Search className="absolute left-3 top-2.5 text-zinc-400" size={12} />
            </div>
          </div>

          <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white relative">
            {isStudentsLoading && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
                <RefreshCw size={24} className="text-zinc-500 animate-spin" />
              </div>
            )}

            <div className={`overflow-x-auto transition duration-250 ${isStudentsLoading ? "blur-[1.5px]" : ""}`}>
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
                  {studentsList.length === 0 && !isStudentsLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-16 text-center text-zinc-400 italic">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <User size={28} className="text-zinc-300" />
                          <span>Tidak ada siswa terdaftar di kelas ini.</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    studentsList.map((student: any, index: number) => {
                      const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;
                      return (
                        <TableRow key={student.id}>
                          <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                            {rowNumber}
                          </TableCell>
                          <TableCell className="font-mono text-zinc-900 font-bold">
                            {student.student_number || "-"}
                          </TableCell>
                          <TableCell className="font-bold text-zinc-900">
                            {student.full_name}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-0.5 text-sm text-zinc-600">
                              {student.email && (
                                <div className="flex items-center gap-1.5">
                                  <Mail size={12} className="text-zinc-400 shrink-0" />
                                  <span className="font-mono">{student.email}</span>
                                </div>
                              )}
                              {student.phone_number && (
                                <div className="flex items-center gap-1.5">
                                  <Phone size={12} className="text-zinc-400 shrink-0" />
                                  <span>{student.phone_number}</span>
                                </div>
                              )}
                              {!student.email && !student.phone_number && <span>-</span>}
                            </div>
                          </TableCell>
                          <TableCell className="text-center w-24">
                            {student.status === "placed" || student.status === "pkl" ? (
                              <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-bold text-emerald-700 uppercase tracking-wide">
                                Aktif PKL
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-bold text-amber-700 uppercase tracking-wide">
                                Belum PKL
                              </span>
                            )}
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
              dataCount={studentsList.length}
              onPageChange={(page) => setStudentsPage(page)}
              isLoading={isStudentsLoading}
            />
          </div>

        </div>

      </div>

    </div>
  );
}
