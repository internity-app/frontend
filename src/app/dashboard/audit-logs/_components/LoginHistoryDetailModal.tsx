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
      title="Detail Riwayat Login"
      size="md"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-zinc-100">
          <div className="p-2.5 rounded-full bg-blue-50 text-blue-600">
            <UserCheck size={20} />
          </div>
          <div>
            <h3 className="font-bold text-zinc-900 text-lg">{selectedLoginHistory.user?.full_name || "-"}</h3>
            <p className="text-xs text-zinc-500">Username: @{selectedLoginHistory.user?.username || "-"}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Aktivitas</span>
            <span className="font-semibold text-zinc-800 block mt-1">LOGIN</span>
          </div>
          <div>
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Waktu Login</span>
            <span className="font-semibold text-zinc-800 block mt-1">{formatTimestamp(selectedLoginHistory.login_at || selectedLoginHistory.created_at)}</span>
          </div>
          <div>
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Alamat IP</span>
            <span className="font-semibold text-zinc-800 block mt-1 font-mono">{selectedLoginHistory.ip_address || "-"}</span>
          </div>
          <div>
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Status Sesi</span>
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
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Waktu Logout</span>
              <span className="font-semibold text-zinc-800 block mt-1">{formatTimestamp(selectedLoginHistory.logout_at)}</span>
            </div>
          )}
          <div className="col-span-2">
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">User Agent</span>
            <span className="text-zinc-600 block mt-1 text-xs font-mono bg-zinc-50 p-2 border border-zinc-100 rounded break-all">
              {selectedLoginHistory.user_agent || "-"}
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-end pt-4 mt-6 border-t border-zinc-100">
        <Button variant="outline" size="sm" onClick={() => setSelectedLoginHistory(null)} className="cursor-pointer">
          Tutup
        </Button>
      </div>
    </Modal>
  );
}
