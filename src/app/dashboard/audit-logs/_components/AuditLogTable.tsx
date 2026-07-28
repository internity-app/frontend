"use client";

import React from "react";
import { Info, RefreshCw, Eye } from "lucide-react";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TablePagination,
} from "@/components/ui/Table";

import Button from "@/components/ui/Button";

import { AuditLog, PaginatedMeta } from "@/types";

interface AuditLogTableProps {
  logs: AuditLog[];
  auditPagination: PaginatedMeta;
  isLoading: boolean;
  setAuditPage: (page: number) => void;
  onPerPageChange?: (perPage: number) => void;
  formatTimestamp: (dateStr?: string | null) => string;
  getActionBadgeClass: (action: string) => string;
  setSelectedLog: (log: AuditLog) => void;
}

export default function AuditLogTable({
  logs,
  auditPagination,
  isLoading,
  setAuditPage,
  onPerPageChange,
  formatTimestamp,
  getActionBadgeClass,
  setSelectedLog,
}: AuditLogTableProps) {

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
              <TableHead>Tabel</TableHead>
              <TableHead>Aksi</TableHead>
              <TableHead>Pengguna</TableHead>
              <TableHead>IP Address</TableHead>
              <TableHead>Waktu</TableHead>
              <TableHead className="text-right w-20">Detail</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 && !isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center text-zinc-400 italic">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Info size={28} className="text-zinc-300" />
                    <span>Belum ada data jejak audit database.</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log, index: number) => {
                const rowNumber =
                  index + 1 + (auditPagination.current_page - 1) * auditPagination.per_page;
                return (
                  <TableRow key={log.id}>
                    <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                      {rowNumber}
                    </TableCell>
                    <TableCell className="font-semibold text-zinc-900 font-mono text-sm">
                      {log.table_name || "-"}
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center rounded px-2.5 py-0.5 text-xs font-bold ${getActionBadgeClass(log.action)}`}>
                        {log.action || "-"}
                      </span>
                    </TableCell>
                    <TableCell className="font-semibold text-zinc-700">
                      {log.user?.full_name || `User ID: ${log.user_id || "-"}`}
                    </TableCell>
                    <TableCell className="font-mono text-zinc-500 text-xs">
                      {log.ip_address || "-"}
                    </TableCell>
                    <TableCell className="text-zinc-500 font-mono text-xs">
                      {formatTimestamp(log.created_at)}
                    </TableCell>
                    <TableCell className="text-right w-20">
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => setSelectedLog(log)}
                        title="Tinjau Detail Log"
                      >
                        <Eye size={13} />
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
        current_page={auditPagination.current_page}
        last_page={auditPagination.last_page}
        total={auditPagination.total}
        per_page={auditPagination.per_page}
        dataCount={logs.length}
        onPageChange={(page) => setAuditPage(page)}
        onPerPageChange={onPerPageChange}
        isLoading={isLoading}
      />
    </div>
  );
}
