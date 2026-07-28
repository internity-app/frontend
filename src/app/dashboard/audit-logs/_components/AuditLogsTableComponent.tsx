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
        {auditLogs.map((log) => {
          const rec = log as unknown as Record<string, unknown>;
          const eventText = (rec.event as string) || log.action || "Activity Log";
          const causerName = log.user?.username || log.user?.email || (rec.causer_name as string) || "Sistem";

          return (
            <TableRow key={log.id}>
              <TableCell className="font-semibold text-slate-900">
                <div className="flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-blue-500" />
                  <span>{eventText}</span>
                </div>
              </TableCell>
              <TableCell>{causerName}</TableCell>
              <TableCell className="text-xs text-slate-500">{log.ip_address || "-"}</TableCell>
              <TableCell className="text-xs text-slate-500">{log.created_at || "-"}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
