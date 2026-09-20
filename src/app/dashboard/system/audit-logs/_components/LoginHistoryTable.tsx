"use client";

import { Info, Eye, CheckCircle, Clock } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { LoginHistory, PaginatedMeta } from "@/types";

interface LoginHistoryTableProps {
  loginHistories: LoginHistory[];
  loginPagination: PaginatedMeta;
  isLoading: boolean;
  setLoginPage: (page: number) => void;
  onPerPageChange?: (perPage: number) => void;
  formatTimestamp: (dateStr?: string | null) => string;
  setSelectedLoginHistory: (history: LoginHistory) => void;
}

export default function LoginHistoryTable({
  loginHistories,
  loginPagination,
  isLoading,
  setLoginPage,
  onPerPageChange,
  formatTimestamp,
  setSelectedLoginHistory,
}: LoginHistoryTableProps) {
  if (isLoading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-internity border-t-transparent mb-2"></div>
        <p className="text-xs font-semibold">Memuat riwayat login pengguna...</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-2xs relative animate-in fade-in duration-200">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="w-auto">
            <TableRow>
              <TableHead className="text-center w-12">No</TableHead>
              <TableHead className="w-auto">Nama Pengguna</TableHead>
              <TableHead className="w-auto">Email</TableHead>
              <TableHead className="w-auto">IP Address</TableHead>
              <TableHead className="w-auto">Waktu Login</TableHead>
              <TableHead className="w-auto">Status Sesi</TableHead>
              <TableHead className="text-center w-20">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loginHistories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center text-slate-500 italic">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Info size={28} className="text-slate-500/60" />
                    <span>Belum ada data riwayat login pengguna.</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              loginHistories.map((history, index: number) => {
                const rowNumber =
                  index + 1 + (loginPagination.current_page - 1) * loginPagination.per_page;
                const isActive = !history.logout_at;

                return (
                  <TableRow key={history.id}>
                    <TableCell className="text-center w-12 font-mono text-xs text-slate-500 font-medium">
                      {rowNumber}
                    </TableCell>
                    <TableCell className="font-bold text-navy-internity text-xs">
                      {history.user?.full_name || "-"}
                    </TableCell>
                    <TableCell className="font-mono text-slate-500 text-xs">
                      {history.user?.email || "-"}
                    </TableCell>
                    <TableCell className="font-mono text-slate-500 text-xs">
                      {history.ip_address || "-"}
                    </TableCell>
                    <TableCell className="text-slate-500 font-mono text-xs">
                      {formatTimestamp(history.login_at)}
                    </TableCell>
                    <TableCell>
                      {isActive ? (
                        <Badge variant="success">
                          <CheckCircle size={10} className="mr-1 inline" /> AKTIF
                        </Badge>
                      ) : (
                        <Badge variant="neutral">
                          <Clock size={10} className="mr-1 inline" /> SELESAI
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-center w-20">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setSelectedLoginHistory(history)}
                        title="Tinjau Detail Sesi"
                      >
                        <Eye size={14} className="text-blue-700" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <TablePagination
        current_page={loginPagination.current_page}
        last_page={loginPagination.last_page}
        total={loginPagination.total}
        per_page={loginPagination.per_page}
        dataCount={loginHistories.length}
        onPageChange={(page) => setLoginPage(page)}
        onPerPageChange={onPerPageChange}
        isLoading={isLoading}
      />
    </div>
  );
}
