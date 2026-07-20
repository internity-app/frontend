"use client";

import React from "react";
import { X, UserCheck } from "lucide-react";
import Button from "@/components/ui/Button";

interface LoginHistoryDetailModalProps {
  selectedLoginHistory: any;
  setSelectedLoginHistory: (history: any) => void;
  formatTimestamp: (dateStr: string) => string;
}

export default function LoginHistoryDetailModal({
  selectedLoginHistory,
  setSelectedLoginHistory,
  formatTimestamp,
}: LoginHistoryDetailModalProps) {
  if (!selectedLoginHistory) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white rounded-lg border border-zinc-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 bg-zinc-50">
          <h2 className="text-base font-bold text-zinc-950">Detail Riwayat Login</h2>
          <button onClick={() => setSelectedLoginHistory(null)} className="text-zinc-400 hover:text-zinc-800 transition cursor-pointer">
            <X size={18} />
          </button>
        </div>
        <div className="p-6 space-y-4">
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
              <span className={`inline-flex items-center rounded px-2.5 py-0.5 mt-1 text-xs font-bold border ${
                selectedLoginHistory.logout_at 
                  ? "bg-zinc-100 text-zinc-500 border-zinc-200" 
                  : "bg-emerald-100/60 text-emerald-800 border-emerald-200"
              }`}>
                {selectedLoginHistory.logout_at ? "Sudah Logout" : "Sesi Aktif"}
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
        <div className="flex items-center justify-end px-5 py-4 border-t border-zinc-100 bg-zinc-50">
          <Button variant="outline" size="sm" onClick={() => setSelectedLoginHistory(null)} className="cursor-pointer">
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
