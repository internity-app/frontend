"use client";

import React from "react";
import { Info, RefreshCw, Eye, CheckCircle, Clock } from "lucide-react";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TablePagination,
} from "@/components/ui/Table";

interface LoginHistoryTableProps {
  loginHistories: any[];
  loginPagination: any;
  isLoading: boolean;
  setLoginPage: (page: number) => void;
  formatTimestamp: (dateStr: string) => string;
  setSelectedLoginHistory: (history: any) => void;
}

export default function LoginHistoryTable({
  loginHistories,
  loginPagination,
  isLoading,
  setLoginPage,
  formatTimestamp,
  setSelectedLoginHistory,
}: LoginHistoryTableProps) {
  return (
    <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative animate-in fade-in duration-200">
      {isLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
          <RefreshCw size={24} className="text-zinc-500 animate-spin" />
        </div>
      )}

      <div className={`overflow-x-auto transition duration-250 ${isLoading ? "blur-[1.5px]" : ""}`}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-center w-12">No</TableHead>
              <TableHead>Nama Pengguna</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>IP Address</TableHead>
              <TableHead>Waktu Login</TableHead>
              <TableHead>Status Sesi</TableHead>
              <TableHead className="text-right w-20">Detail</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loginHistories.length === 0 && !isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center text-zinc-400 italic">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Info size={28} className="text-zinc-300" />
                    <span>Belum ada data riwayat login pengguna.</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              loginHistories.map((history: any, index: number) => {
                const rowNumber =
                  index + 1 + (loginPagination.current_page - 1) * loginPagination.per_page;
                const isActive = !history.logout_at;
                return (
                  <TableRow key={history.id}>
                    <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                      {rowNumber}
                    </TableCell>
                    <TableCell className="font-bold text-zinc-950">
                      {history.user?.full_name || "-"}
                    </TableCell>
                    <TableCell className="font-mono text-zinc-600 text-sm">
                      {history.user?.email || "-"}
                    </TableCell>
                    <TableCell className="font-mono text-zinc-500 text-xs">
                      {history.ip_address || "-"}
                    </TableCell>
                    <TableCell className="text-zinc-500 font-mono text-xs">
                      {formatTimestamp(history.login_at || history.created_at)}
                    </TableCell>
                    <TableCell>
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700 uppercase tracking-wide">
                          <CheckCircle size={10} /> Aktif
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-xs font-bold text-zinc-500 uppercase tracking-wide">
                          <Clock size={10} /> Selesai
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right w-20">
                      <button
                        onClick={() => setSelectedLoginHistory(history)}
                        className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                        title="Tinjau Detail Sesi"
                      >
                        <Eye size={13} />
                      </button>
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
        isLoading={isLoading}
      />
    </div>
  );
}
