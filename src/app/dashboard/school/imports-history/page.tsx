"use client";

import { useState } from "react";
import { FileUp, Eye, AlertCircle, Loader2 } from "lucide-react";
import dynamic from "next/dynamic";

import PageHeader from "@/components/ui/PageHeader";
import Select from "@/components/ui/Select";
import FilterContainer from "@/components/ui/FilterContainer";
import PermissionGate from "@/components/auth/PermissionGate";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

import { useAuthStore } from "@/stores/useAuthStore";
import { usePagination } from "@/hooks";
import { useImportBatchesQuery } from "@/hooks/queries/school/importsTrackingQueries";
import { useSchoolProfileQuery } from "@/hooks/queries/school/profileQueries";
import { ROLE_IDS } from "@/constants";

const ImportDetailModal = dynamic(() => import("./_components/ImportDetailModal"), { ssr: false });

export default function ImportsHistoryPage() {
  const { hasPermission, hasRole } = useAuthStore();
  const canRead = hasPermission("students:read") || hasPermission("companies:read");
  const isSuperAdmin = hasRole(ROLE_IDS.SUPER_ADMIN);

  const { data: schoolProfile } = useSchoolProfileQuery();

  const { currentPage, perPage, goToPage, setPerPage } = usePagination({ initialPerPage: 10 });

  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);

  const queryParams = {
    page: currentPage,
    per_page: perPage,
    status: statusFilter,
    type: typeFilter,
    ...(isSuperAdmin && schoolProfile?.id ? { school_id: schoolProfile.id } : {}),
  };

  const isQueryEnabled = canRead && (!isSuperAdmin || Boolean(schoolProfile?.id));
  const { data: batchesData, isLoading, error } = useImportBatchesQuery(queryParams, isQueryEnabled);

  const statusOptions = [
    { value: "", label: "Semua Status" },
    { value: "completed", label: "Selesai" },
    { value: "processing", label: "Diproses" },
    { value: "pending", label: "Menunggu" },
    { value: "failed", label: "Gagal" },
  ];

  const typeOptions = [
    { value: "", label: "Semua Tipe" },
    { value: "students", label: "Siswa" },
    { value: "companies", label: "Perusahaan" },
    { value: "placements", label: "Penempatan" },
    { value: "users", label: "Pengguna" },
  ];

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "completed": return <Badge variant="success">Selesai</Badge>;
      case "processing": return <Badge variant="warning">Diproses</Badge>;
      case "pending": return <Badge variant="warning">Menunggu</Badge>;
      case "failed": return <Badge variant="danger">Gagal</Badge>;
      default: return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const formatImportType = (type: string) => {
    switch (type?.toLowerCase()) {
      case "students": return "Siswa";
      case "companies": return "Perusahaan";
      case "placements": return "Penempatan";
      case "users": return "Pengguna";
      default: return type ? type : "Tidak Diketahui";
    }
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Riwayat Import Data"
          subtitle="Pantau riwayat unggahan file Excel dan periksa log kegagalan tiap baris secara spesifik."
          icon={FileUp}
        />

        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-100">
          <FilterContainer
            hasActiveFilters={Boolean(statusFilter || typeFilter)}
            onReset={() => {
              setStatusFilter("");
              setTypeFilter("");
              goToPage(1);
            }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  goToPage(1);
                }}
                options={typeOptions}
              />
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  goToPage(1);
                }}
                options={statusOptions}
              />
            </div>
          </FilterContainer>
        </div>

        <div className="overflow-hidden border border-slate-200 rounded-xl bg-white shadow-xs">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16 text-center">No</TableHead>
                <TableHead>Nama File & Tipe</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-center">Sukses / Lewat / Gagal / Total</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-500">
                      <Loader2 className="h-6 w-6 animate-spin mb-2" />
                      Memuat data riwayat import...
                    </div>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-red-500">
                    <div className="flex flex-col items-center justify-center">
                      <AlertCircle className="h-6 w-6 mb-2 text-red-500" />
                      Gagal memuat data riwayat import.
                    </div>
                  </TableCell>
                </TableRow>
              ) : !batchesData?.data || batchesData.data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-slate-500 italic">
                    Belum ada riwayat import data yang ditemukan.
                  </TableCell>
                </TableRow>
              ) : (
                batchesData.data.map((batch, index) => {
                  const no = (currentPage - 1) * perPage + index + 1;
                  const dateStr = batch.created_at
                    ? new Date(batch.created_at).toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    })
                    : "-";

                  return (
                    <TableRow key={batch.id} className="hover:bg-slate-50/50">
                      <TableCell className="text-center font-mono text-xs text-slate-500 font-medium">
                        {no}
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-navy-internity text-sm max-w-50 sm:max-w-75 truncate" title={`Import Data ${formatImportType(batch.type)}`}>
                          {`Import Data ${formatImportType(batch.type)}`}
                        </div>
                        <div className="text-xs text-slate-500 font-mono mt-0.5 capitalize">
                          {batch.type || "-"}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {dateStr}
                      </TableCell>
                      <TableCell className="text-center">
                        {getStatusBadge(batch.status)}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-mono">
                          <span className="text-teal-600 font-medium bg-teal-50 px-1.5 py-0.5 rounded" title="Sukses">{batch.success_count || 0}</span>
                          <span className="text-slate-300">/</span>
                          <span className="text-amber-600 font-medium bg-amber-50 px-1.5 py-0.5 rounded" title="Dilewati">{batch.skipped_count || 0}</span>
                          <span className="text-slate-300">/</span>
                          <span className="text-red-600 font-medium bg-red-50 px-1.5 py-0.5 rounded" title="Gagal">{batch.failed_count || 0}</span>
                          <span className="text-slate-300">/</span>
                          <span className="text-slate-600 font-medium bg-slate-100 px-1.5 py-0.5 rounded" title="Total">{batch.total_rows || 0}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedBatchId(batch.id)}
                          className="hover:bg-teal-50 hover:text-teal-internity hover:border-teal-200"
                        >
                          <Eye size={14} className="mr-1.5" />
                          Log Detail
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {batchesData && batchesData.data.length > 0 && (
            <TablePagination
              current_page={currentPage}
              last_page={batchesData.meta?.last_page || 1}
              total={batchesData.meta?.total || 0}
              per_page={perPage}
              dataCount={batchesData.data.length}
              onPageChange={goToPage}
              onPerPageChange={setPerPage}
              isLoading={isLoading}
            />
          )}
        </div>

        {selectedBatchId && (
          <ImportDetailModal
            isOpen={!!selectedBatchId}
            onClose={() => setSelectedBatchId(null)}
            batchId={selectedBatchId}
            schoolId={isSuperAdmin ? schoolProfile?.id : undefined}
          />
        )}
      </div>
    </PermissionGate>
  );
}
