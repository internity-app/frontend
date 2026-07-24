"use client";

import React from "react";
import { X, Server } from "lucide-react";
import Button from "@/components/ui/Button";

interface AuditLogDetailModalProps {
  selectedLog: any;
  setSelectedLog: (log: any) => void;
  formatTimestamp: (dateStr: string) => string;
  getActionBadgeClass: (action: string) => string;
}

import Modal from "@/components/ui/Modal";

interface AuditLogDetailModalProps {
  selectedLog: any;
  setSelectedLog: (log: any) => void;
  formatTimestamp: (dateStr: string) => string;
  getActionBadgeClass: (action: string) => string;
}

export default function AuditLogDetailModal({
  selectedLog,
  setSelectedLog,
  formatTimestamp,
  getActionBadgeClass,
}: AuditLogDetailModalProps) {
  if (!selectedLog) return null;

  return (
    <Modal
      isOpen={!!selectedLog}
      onClose={() => setSelectedLog(null)}
      title="Detail Jejak Audit"
      size="lg"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-zinc-100">
          <div className="p-2.5 rounded-full bg-blue-50 text-blue-600">
            <Server size={20} />
          </div>
          <div>
            <h3 className="font-bold text-zinc-900 text-lg">Tabel: {selectedLog.table_name || "-"}</h3>
            <p className="text-xs text-zinc-500">Record ID: {selectedLog.record_id || "-"}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Aktivitas</span>
            <span className={`inline-flex items-center rounded px-2 py-0.5 mt-1 text-xs font-bold ${getActionBadgeClass(selectedLog.action)}`}>
              {selectedLog.action || "-"}
            </span>
          </div>
          <div>
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Waktu Kejadian</span>
            <span className="font-semibold text-zinc-800 block mt-1">{formatTimestamp(selectedLog.created_at)}</span>
          </div>
          <div>
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Dilakukan Oleh</span>
            <span className="font-semibold text-zinc-800 block mt-1">
              {selectedLog.user?.full_name || `User ID: ${selectedLog.user_id || "-"}`}
            </span>
          </div>
          <div>
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Alamat IP</span>
            <span className="font-semibold text-zinc-800 block mt-1 font-mono">{selectedLog.ip_address || "-"}</span>
          </div>
          <div className="col-span-2">
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">User Agent</span>
            <span className="text-zinc-600 block mt-1 text-xs font-mono bg-zinc-50 p-2 border border-zinc-100 rounded break-all">
              {selectedLog.user_agent || "-"}
            </span>
          </div>
          {selectedLog.old_values && Object.keys(selectedLog.old_values).length > 0 && (
            <div className="col-span-2">
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">Nilai Lama (Sebelum)</span>
              <pre className="text-[10px] font-mono bg-zinc-50 p-3 border border-zinc-200 rounded max-h-40 overflow-y-auto text-zinc-700">
                {JSON.stringify(selectedLog.old_values, null, 2)}
              </pre>
            </div>
          )}
          {selectedLog.new_values && Object.keys(selectedLog.new_values).length > 0 && (
            <div className="col-span-2">
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">Nilai Baru (Sesudah)</span>
              <pre className="text-[10px] font-mono bg-zinc-50 p-3 border border-zinc-200 rounded max-h-40 overflow-y-auto text-zinc-700">
                {JSON.stringify(selectedLog.new_values, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center justify-end pt-4 mt-6 border-t border-zinc-100">
        <Button variant="outline" size="sm" onClick={() => setSelectedLog(null)} className="cursor-pointer">
          Tutup
        </Button>
      </div>
    </Modal>
  );
}
