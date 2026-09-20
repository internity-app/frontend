"use client";

import { Info, Eye } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { AuditLog, PaginatedMeta } from "@/types";

interface AuditLogTableProps {
  logs: AuditLog[];
  auditPagination: PaginatedMeta;
  isLoading: boolean;
  setAuditPage: (page: number) => void;
  onPerPageChange?: (perPage: number) => void;
  formatTimestamp: (dateStr?: string | null) => string;
  setSelectedLog: (log: AuditLog) => void;
}

export default function AuditLogTable({
  logs,
  auditPagination,
  isLoading,
  setAuditPage,
  onPerPageChange,
  formatTimestamp,
  setSelectedLog,
}: AuditLogTableProps) {
  const getActionBadge = (action: string) => {
    const act = (action || "").toLowerCase();
    if (act === "create" || act === "login") {
      return <Badge variant="success">{action || "CREATE"}</Badge>;
    }
    if (act === "delete" || act === "logout") {
      return <Badge variant="danger">{action || "DELETE"}</Badge>;
    }
    if (act === "update") {
      return <Badge variant="warning">{action || "UPDATE"}</Badge>;
    }
    return <Badge variant="neutral">{action || "-"}</Badge>;
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-internity border-t-transparent mb-2"></div>
        <p className="text-xs font-semibold">Memuat data jejak audit database...</p>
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
              <TableHead className="w-auto">Tabel Database</TableHead>
              <TableHead className="w-auto">Jenis Aktivitas</TableHead>
              <TableHead className="w-auto">Pengguna Eksekutor</TableHead>
              <TableHead className="w-auto">IP Address</TableHead>
              <TableHead className="w-auto">Waktu Kejadian</TableHead>
              <TableHead className="text-center w-20">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center text-slate-500 italic">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Info size={28} className="text-slate-500/60" />
                    <span>Belum ada data jejak audit database.</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log, index: number) => {
                const rowNumber =
                  index + 1 + (auditPagination.current_page - 1) * auditPagination.per_page;
                const executorName = log.user?.full_name ?? "-";

                return (
                  <TableRow key={log.id}>
                    <TableCell className="text-center w-12 font-mono text-xs text-slate-500 font-medium">
                      {rowNumber}
                    </TableCell>
                    <TableCell className="font-bold text-navy-internity font-mono text-xs">
                      {log.table_name || "-"}
                    </TableCell>
                    <TableCell>
                      {getActionBadge(log.action)}
                    </TableCell>
                    <TableCell className="font-semibold text-navy-internity text-xs">
                      {executorName}
                    </TableCell>
                    <TableCell className="font-mono text-slate-500 text-xs">
                      {log.ip_address || "-"}
                    </TableCell>
                    <TableCell className="text-slate-500 font-mono text-xs">
                      {formatTimestamp(log.created_at)}
                    </TableCell>
                    <TableCell className="text-center w-20">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setSelectedLog(log)}
                        title="Tinjau Detail Log"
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
