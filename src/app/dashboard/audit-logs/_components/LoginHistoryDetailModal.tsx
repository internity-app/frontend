"use client";

import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { UserCheck } from "lucide-react";
import { LoginHistory } from "@/types";

interface LoginHistoryDetailModalProps {
  selectedLoginHistory: LoginHistory | null;
  setSelectedLoginHistory: (history: LoginHistory | null) => void;
  formatTimestamp: (dateStr?: string | null) => string;
}

export default function LoginHistoryDetailModal({
  selectedLoginHistory,
  setSelectedLoginHistory,
  formatTimestamp,
}: LoginHistoryDetailModalProps) {
  if (!selectedLoginHistory) return null;

  return (
    <Modal
      isOpen={!!selectedLoginHistory}
      onClose={() => setSelectedLoginHistory(null)}
      title="Detail Riwayat Sesi Login"
      size="md"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-border">
          <div className="p-2.5 rounded-full bg-teal/10 text-teal">
            <UserCheck size={20} />
          </div>
          <div>
            <h3 className="font-bold text-navy text-base">{selectedLoginHistory.user?.full_name || "-"}</h3>
            <p className="text-xs text-text-muted font-mono">Username: @{selectedLoginHistory.user?.username || "-"}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Aktivitas</span>
            <span className="font-semibold text-navy block mt-1 font-mono">LOGIN</span>
          </div>
          <div>
            <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Waktu Login</span>
            <span className="font-semibold text-navy block mt-1 font-mono">{formatTimestamp(selectedLoginHistory.login_at || selectedLoginHistory.created_at)}</span>
          </div>
          <div>
            <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Alamat IP</span>
            <span className="font-semibold text-navy block mt-1 font-mono">{selectedLoginHistory.ip_address || "-"}</span>
          </div>
          <div>
            <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Status Sesi</span>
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
              <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Waktu Logout</span>
              <span className="font-semibold text-navy block mt-1 font-mono">{formatTimestamp(selectedLoginHistory.logout_at)}</span>
            </div>
          )}
          <div className="col-span-2">
            <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">User Agent</span>
            <span className="text-navy block mt-1 text-xs font-mono bg-bg p-2.5 border border-border rounded break-all">
              {selectedLoginHistory.user_agent || "-"}
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-end pt-4 mt-6 border-t border-border">
        <Button variant="ghost" size="sm" onClick={() => setSelectedLoginHistory(null)}>
          Tutup
        </Button>
      </div>
    </Modal>
  );
}
