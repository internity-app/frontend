"use client";

import React from "react";
import { AxiosError } from "axios";
import { Company, ApiErrorResponse } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, Building2, ExternalLink, Users, Building, ShieldCheck, Clock, Calendar, GraduationCap } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";

interface CompaniesTableComponentProps {
  companies: Company[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate: boolean;
  canDelete: boolean;
  isSchoolManagement: boolean;
  currentPage: number;
  perPage: number;
  onEdit: (company: Company) => void;
  onDelete: (company: Company) => void;
  onDetail: (company: Company) => void;
  onManageBranches: (company: Company) => void;
  onManageStaffs: (company: Company) => void;
  onManageShifts: (company: Company) => void;
  onManageSchedules: (company: Company) => void;
  onManageAllocations: (company: Company) => void;
  onManageQuota: (company: Company) => void;
  getCompanyStatusBadge: (status?: string) => React.ReactNode;
}

export function CompaniesTableComponent({
  companies,
  isLoading,
  error,
  canUpdate,
  canDelete,
  isSchoolManagement,
  currentPage,
  perPage,
  onEdit,
  onDelete,
  onDetail,
  onManageBranches,
  onManageStaffs,
  onManageShifts,
  onManageSchedules,
  onManageAllocations,
  onManageQuota,
  getCompanyStatusBadge,
}: CompaniesTableComponentProps) {
  const { hasPermission } = useAuthStore();

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="text-center w-12">No</TableHead>
          <TableHead className="w-auto">Nama Perusahaan</TableHead>
          {isSchoolManagement && (
            <TableHead className="text-center w-140">Kelola Operasional</TableHead>
          )}
          <TableHead className="w-auto">Email Kantor</TableHead>
          <TableHead className="w-auto">Website</TableHead>
          <TableHead className="text-center">Sisa Kuota / Total</TableHead>
          <TableHead className="text-center w-36">Status</TableHead>
          <TableHead className="text-right w-32">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={isSchoolManagement ? 8 : 7} className="py-20 text-center text-slate-500 italic">
              Memuat data perusahaan...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={isSchoolManagement ? 8 : 7} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : companies.length === 0 ? (
          <TableRow>
            <TableCell colSpan={isSchoolManagement ? 8 : 7} className="py-20 text-center text-slate-500 italic">
              Belum ada data perusahaan mitra terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          companies.map((company: Company, index: number) => {
            const rowNumber = index + 1 + (currentPage - 1) * perPage;
            const statusStr = company.partnership_status;

            return (
              <TableRow key={company.id}>
                <TableCell className="text-center w-12 font-mono font-medium text-slate-500">
                  {rowNumber}
                </TableCell>
                
                <TableCell className="font-semibold text-navy-internity">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-blue-700/10 text-blue-700 border border-blue-700/20 flex items-center justify-center shrink-0">
                      <Building2 size={16} />
                    </div>
                    <div className="min-w-0">
                      <span className="font-bold text-navy-internity block truncate max-w-64" title={company.name}>
                        {company.name}
                      </span>
                    </div>
                  </div>
                </TableCell>

                {isSchoolManagement && (
                  <TableCell className="text-center w-140">
                    <div className="flex items-center justify-start gap-1 flex-wrap">
                      <PermissionGate canAccess={hasPermission("company-branches:read")}>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onManageBranches(company)}
                          className="text-xs flex items-center gap-1 py-1 px-2 border-slate-200 hover:border-blue-700/30 hover:bg-blue-700/10"
                          title="Kelola Cabang Perusahaan"
                        >
                          <Building size={12} className="text-blue-700 shrink-0" />
                          <span>Cabang</span>
                        </Button>
                      </PermissionGate>

                    <PermissionGate canAccess={hasPermission("company-staffs:read")}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onManageStaffs(company)}
                        className="text-xs flex items-center gap-1 py-1 px-2 border-slate-200 hover:border-teal-internity/30 hover:bg-teal-internity/10"
                        title="Kelola Staf Pembimbing Lapangan"
                      >
                        <Users size={12} className="text-teal-internity shrink-0" />
                        <span>Staf</span>
                      </Button>
                    </PermissionGate>

                    <PermissionGate canAccess={hasPermission("work-schedules:read")}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onManageShifts(company)}
                        className="text-xs flex items-center gap-1 py-1 px-2 border-slate-200 hover:border-amber-500/30 hover:bg-amber-500/10"
                        title="Kelola Shift Kerja Cabang"
                      >
                        <Clock size={12} className="text-amber-500 shrink-0" />
                        <span>Shift</span>
                      </Button>
                    </PermissionGate>

                    <PermissionGate canAccess={hasPermission("schedules-override:read")}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onManageSchedules(company)}
                        className="text-xs flex items-center gap-1 py-1 px-2 border-slate-200 hover:border-blue-700/30 hover:bg-blue-700/10"
                        title="Kelola Kalender & Libur Cabang"
                      >
                        <Calendar size={12} className="text-blue-700 shrink-0" />
                        <span>Jadwal</span>
                      </Button>
                    </PermissionGate>

                    <PermissionGate canAccess={hasPermission("mentor-allocations:read")}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onManageAllocations(company)}
                        className="text-xs flex items-center gap-1 py-1 px-2 border-slate-200 hover:border-amber-500/30 hover:bg-amber-500/10"
                        title="Plotting Alokasi Siswa PKL"
                      >
                        <ShieldCheck size={12} className="text-amber-500 shrink-0" />
                        <span>Alokasi</span>
                      </Button>
                    </PermissionGate>
                    </div>
                  </TableCell>
                )}

                <TableCell className="font-mono text-xs text-slate-500">
                  {company.email || "-"}
                </TableCell>

                <TableCell className="text-xs">
                  {company.website ? (
                    <a
                      href={company.website.startsWith("http") ? company.website : `https://${company.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 hover:underline flex items-center gap-1 font-medium truncate max-w-32"
                    >
                      <span>Website</span>
                      <ExternalLink size={11} />
                    </a>
                  ) : (
                    <span className="text-slate-500 italic">-</span>
                  )}
                </TableCell>

                <TableCell className="text-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onManageQuota(company)}
                    className="font-bold text-navy-internity border-slate-200 hover:bg-teal-internity/10 hover:border-teal-internity/30 hover:text-teal-internity flex items-center gap-1 mx-auto"
                    title="Ubah Kuota Penerimaan Siswa"
                  >
                    <GraduationCap size={12} className="text-teal-internity shrink-0" />
                    <span>
                      {company.available_quota ?? company.student_quota ?? 0} / {company.student_quota || 0} Siswa
                    </span>
                    <Edit2 size={10} className="text-slate-500 ml-0.5" />
                  </Button>
                </TableCell>

                <TableCell className="text-center w-36">
                  {getCompanyStatusBadge(statusStr)}
                </TableCell>

                <TableCell className="text-right w-32">
                  <div className="flex justify-end items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDetail(company)}
                      title="Lihat Detail Profil Perusahaan"
                    >
                      <Eye size={14} className="text-blue-700" />
                    </Button>

                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => onEdit(company)}
                        title="Sunting Perusahaan"
                      >
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    </PermissionGate>

                    <PermissionGate canAccess={canDelete}>
                      <Button
                        variant="danger"
                        size="icon-sm"
                        onClick={() => onDelete(company)}
                        title="Hapus Perusahaan"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </PermissionGate>
                  </div>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
