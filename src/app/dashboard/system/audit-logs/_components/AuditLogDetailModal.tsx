import { Server, RefreshCw } from "lucide-react";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { AuditLog } from "@/types";
import Modal from "@/components/ui/Modal";
import { useAuditLogDetailQuery } from "@/hooks/queries/system/auditLogsQueries";

interface AuditLogDetailModalProps {
  logId?: number | null;
  selectedLog?: AuditLog | null;
  setSelectedLog?: (log: AuditLog | null) => void;
  onClose?: () => void;
  formatTimestamp: (dateStr?: string | null) => string;
}

export default function AuditLogDetailModal({
  logId,
  selectedLog: initialLog,
  setSelectedLog,
  onClose,
  formatTimestamp,
}: AuditLogDetailModalProps) {
  const effectiveId = logId || initialLog?.id || null;
  const isOpen = Boolean(logId || initialLog);

  const { data: fetchedLog, isLoading } = useAuditLogDetailQuery(
    effectiveId,
    isOpen && Boolean(effectiveId)
  );

  const selectedLog = fetchedLog || initialLog;

  const handleClose = () => {
    if (setSelectedLog) setSelectedLog(null);
    if (onClose) onClose();
  };

  if (!isOpen) return null;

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

  const executorName = selectedLog?.user?.full_name ?? "-";

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Detail Jejak Audit Database"
      size="lg"
    >
      {isLoading && !selectedLog ? (
        <div className="flex flex-col items-center justify-center p-12 space-y-3">
          <RefreshCw size={28} className="text-teal-internity animate-spin" />
          <p className="text-xs text-slate-500">Memuat detail jejak audit...</p>
        </div>
      ) : !selectedLog ? (
        <div className="text-center py-10 text-slate-500 text-sm">
          Data jejak audit tidak ditemukan.
        </div>
      ) : (
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
          <div className="p-2.5 rounded-full bg-teal-internity/10 text-teal-internity">
            <Server size={20} />
          </div>
          <div>
            <h3 className="font-bold text-navy-internity text-base font-mono">Tabel: {selectedLog.table_name || "-"}</h3>
            <p className="text-xs text-slate-500 font-mono">Record ID: {selectedLog.record_id || "-"}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Aktivitas</span>
            <div className="mt-1">{getActionBadge(selectedLog.action)}</div>
          </div>
          <div>
            <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Waktu Kejadian</span>
            <span className="font-semibold text-navy-internity block mt-1 font-mono">{formatTimestamp(selectedLog.created_at)}</span>
          </div>
          <div>
            <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Pengguna Eksekutor</span>
            <span className="font-semibold text-navy-internity block mt-1">
              {executorName}
            </span>
          </div>
          <div>
            <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Alamat IP</span>
            <span className="font-semibold text-navy-internity block mt-1 font-mono">{selectedLog.ip_address || "-"}</span>
          </div>
          <div className="col-span-2">
            <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">User Agent</span>
            <span className="text-navy-internity block mt-1 text-xs font-mono bg-slate-50 p-2.5 border border-slate-200 rounded break-all">
              {selectedLog.user_agent || "-"}
            </span>
          </div>
          {Boolean(selectedLog.old_value) && Object.keys(selectedLog.old_value as object).length > 0 && (
            <div className="col-span-2">
              <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs mb-1">Nilai Lama (Sebelum)</span>
              <pre className="text-xs font-mono bg-slate-50 p-3 border border-slate-200 rounded max-h-40 overflow-y-auto text-navy-internity">
                {JSON.stringify(selectedLog.old_value, null, 2)}
              </pre>
            </div>
          )}
          {Boolean(selectedLog.new_value) && Object.keys(selectedLog.new_value as object).length > 0 && (
            <div className="col-span-2">
              <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs mb-1">Nilai Baru (Sesudah)</span>
              <pre className="text-xs font-mono bg-slate-50 p-3 border border-slate-200 rounded max-h-40 overflow-y-auto text-navy-internity">
                {JSON.stringify(selectedLog.new_value, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
      )}
      <div className="flex items-center justify-end pt-4 mt-6 border-t border-slate-200">
        <Button variant="ghost" size="sm" onClick={handleClose}>
          Tutup
        </Button>
      </div>
    </Modal>
  );
}
