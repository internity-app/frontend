"use client";

import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { UserCheck, RefreshCw } from "lucide-react";
import { LoginHistory } from "@/types";
import { useLoginHistoryDetailQuery } from "@/hooks/queries/system/auditLogsQueries";

interface LoginHistoryDetailModalProps {
  historyId?: number | null;
  selectedLoginHistory?: LoginHistory | null;
  setSelectedLoginHistory?: (history: LoginHistory | null) => void;
  onClose?: () => void;
  formatTimestamp: (dateStr?: string | null) => string;
}

export default function LoginHistoryDetailModal({
  historyId,
  selectedLoginHistory: initialHistory,
  setSelectedLoginHistory,
  onClose,
  formatTimestamp,
}: LoginHistoryDetailModalProps) {
  const effectiveId = historyId || initialHistory?.id || null;
  const isOpen = Boolean(historyId || initialHistory);

  const { data: fetchedHistory, isLoading } = useLoginHistoryDetailQuery(
    effectiveId,
    isOpen && Boolean(effectiveId)
  );

  const selectedLoginHistory = fetchedHistory || initialHistory;

  const handleClose = () => {
    if (setSelectedLoginHistory) setSelectedLoginHistory(null);
    if (onClose) onClose();
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Detail Riwayat Sesi Login"
      size="md"
    >
      {isLoading && !selectedLoginHistory ? (
        <div className="flex flex-col items-center justify-center p-12 space-y-3">
          <RefreshCw size={28} className="text-teal-internity animate-spin" />
          <p className="text-xs text-slate-500">Memuat detail riwayat login...</p>
        </div>
      ) : !selectedLoginHistory ? (
        <div className="text-center py-10 text-slate-500 text-sm">
          Data riwayat login tidak ditemukan.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
            <div className="p-2.5 rounded-full bg-teal-internity/10 text-teal-internity">
              <UserCheck size={20} />
            </div>
            <div>
              <h3 className="font-bold text-navy-internity text-base">{selectedLoginHistory.user?.full_name || "-"}</h3>
              <p className="text-xs text-slate-500 font-mono">Username: @{selectedLoginHistory.user?.username || "-"}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Aktivitas</span>
              <span className="font-semibold text-navy-internity block mt-1 font-mono">LOGIN</span>
            </div>
            <div>
              <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Waktu Login</span>
              <span className="font-semibold text-navy-internity block mt-1 font-mono">{formatTimestamp(selectedLoginHistory.login_at)}</span>
            </div>
            <div>
              <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Alamat IP</span>
              <span className="font-semibold text-navy-internity block mt-1 font-mono">{selectedLoginHistory.ip_address || "-"}</span>
            </div>
            <div>
              <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Status Sesi</span>
              <span className="mt-1 block">
                {selectedLoginHistory.logout_at ? (
                  <Badge variant="neutral">Sudah Logout</Badge>
                ) : (
                  <Badge variant="success">Sesi Aktif</Badge>
                )}
              </span>
            </div>
            {selectedLoginHistory.logout_at && (
              <div className="col-span-2">
                <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Waktu Logout</span>
                <span className="font-semibold text-navy-internity block mt-1 font-mono">{formatTimestamp(selectedLoginHistory.logout_at)}</span>
              </div>
            )}
            <div className="col-span-2">
              <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">User Agent</span>
              <span className="text-navy-internity block mt-1 text-xs font-mono bg-slate-50 p-2.5 border border-slate-200 rounded break-all">
                {selectedLoginHistory.user_agent || "-"}
              </span>
            </div>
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
