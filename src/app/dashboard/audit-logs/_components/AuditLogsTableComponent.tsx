import React from "react";
import { AuditLog } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { Activity, User } from "lucide-react";

interface AuditLogsTableComponentProps {
  auditLogs: AuditLog[];
}

export function AuditLogsTableComponent({
  auditLogs,
}: AuditLogsTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Aktivitas / Event</TableHead>
          <TableHead>Pengguna</TableHead>
          <TableHead>IP Address / Device</TableHead>
          <TableHead>Waktu Kejadian</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {auditLogs.map((log) => (
          <TableRow key={log.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
              <div className="flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-blue-500" />
                <span>{(log as any).event || log.action || "Activity Log"}</span>
              </div>
            </TableCell>
            <TableCell>{log.user?.username || log.user?.email || (log as any).causer_name || "Sistem"}</TableCell>
            <TableCell className="text-xs text-slate-500">{log.ip_address || "-"}</TableCell>
            <TableCell className="text-xs text-slate-500">{log.created_at || "-"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
