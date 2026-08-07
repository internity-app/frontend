"use client";

import { Server } from "lucide-react";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { AuditLog } from "@/types";
import Modal from "@/components/ui/Modal";

interface AuditLogDetailModalProps {
  selectedLog: AuditLog | null;
  setSelectedLog: (log: AuditLog | null) => void;
  formatTimestamp: (dateStr?: string | null) => string;
}

export default function AuditLogDetailModal({
  selectedLog,
  setSelectedLog,
  formatTimestamp,
}: AuditLogDetailModalProps) {
  if (!selectedLog) return null;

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

  const executorName = selectedLog.user?.full_name || (selectedLog.user_id ? `User #${selectedLog.user_id}` : "-");

  return (
    <Modal
      isOpen={!!selectedLog}
      onClose={() => setSelectedLog(null)}
      title="Detail Jejak Audit Database"
      size="lg"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-border">
          <div className="p-2.5 rounded-full bg-teal/10 text-teal">
            <Server size={20} />
          </div>
          <div>
            <h3 className="font-bold text-navy text-base font-mono">Tabel: {selectedLog.table_name || "-"}</h3>
            <p className="text-xs text-text-muted font-mono">Record ID: {selectedLog.record_id || "-"}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Aktivitas</span>
            <div className="mt-1">{getActionBadge(selectedLog.action)}</div>
          </div>
          <div>
            <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Waktu Kejadian</span>
            <span className="font-semibold text-navy block mt-1 font-mono">{formatTimestamp(selectedLog.created_at)}</span>
          </div>
          <div>
            <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Pengguna Eksekutor</span>
            <span className="font-semibold text-navy block mt-1">
              {executorName}
            </span>
          </div>
          <div>
            <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Alamat IP</span>
            <span className="font-semibold text-navy block mt-1 font-mono">{selectedLog.ip_address || "-"}</span>
          </div>
          <div className="col-span-2">
            <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">User Agent</span>
            <span className="text-navy block mt-1 text-xs font-mono bg-bg p-2.5 border border-border rounded break-all">
              {selectedLog.user_agent || "-"}
            </span>
          </div>
          {selectedLog.old_value && Object.keys(selectedLog.old_value).length > 0 && (
            <div className="col-span-2">
              <span className="block font-bold text-navy uppercase tracking-wider text-[10px] mb-1">Nilai Lama (Sebelum)</span>
              <pre className="text-xs font-mono bg-bg p-3 border border-border rounded max-h-40 overflow-y-auto text-navy">
                {JSON.stringify(selectedLog.old_value, null, 2)}
              </pre>
            </div>
          )}
          {selectedLog.new_value && Object.keys(selectedLog.new_value).length > 0 && (
            <div className="col-span-2">
              <span className="block font-bold text-navy uppercase tracking-wider text-[10px] mb-1">Nilai Baru (Sesudah)</span>
              <pre className="text-xs font-mono bg-bg p-3 border border-border rounded max-h-40 overflow-y-auto text-navy">
                {JSON.stringify(selectedLog.new_value, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center justify-end pt-4 mt-6 border-t border-border">
        <Button variant="ghost" size="sm" onClick={() => setSelectedLog(null)}>
          Tutup
        </Button>
      </div>
    </Modal>
  );
}
