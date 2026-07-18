"use client";

import React from "react";
import { AlertTriangle, ChevronRight } from "lucide-react";
import Button from "@/components/ui/Button";

interface BranchOverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  selectedBranchId: string;
  setSelectedBranchId: (val: string) => void;
  branches: any[];
  targetBranch: any;
  branchStartDate: string;
  setBranchStartDate: (val: string) => void;
  branchEndDate: string;
  setBranchEndDate: (val: string) => void;
  overrideType: string;
  setOverrideType: (val: string) => void;
  branchNotes: string;
  setBranchNotes: (val: string) => void;
}

export default function BranchOverrideModal({
  isOpen,
  onClose,
  onSubmit,
  selectedBranchId,
  setSelectedBranchId,
  branches,
  targetBranch,
  branchStartDate,
  setBranchStartDate,
  branchEndDate,
  setBranchEndDate,
  overrideType,
  setOverrideType,
  branchNotes,
  setBranchNotes
}: BranchOverrideModalProps) {
  if (!isOpen) return null;

  return (
    <div 
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150 cursor-pointer"
    >
      <div className="w-full max-w-md bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 cursor-default">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
          <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
            <AlertTriangle size={18} className="text-zinc-500" />
            Hari Libur / Pengecualian Cabang
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
          >
            <ChevronRight size={16} className="rotate-90" />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="p-6 space-y-4">
            {selectedBranchId ? (
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 space-y-1 animate-in fade-in">
                <div className="text-xs font-bold text-zinc-400 uppercase">Cabang Terpilih</div>
                <div className="text-sm font-bold text-zinc-800">
                  {targetBranch?.name}
                </div>
                <div className="text-xs text-zinc-500 font-medium">
                  Kebijakan: {targetBranch?.holiday_policy}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 animate-in fade-in">
                <label className="text-sm font-bold text-zinc-700">Pilih Kantor Cabang</label>
                <select
                  value={selectedBranchId}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                  className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
                  required
                >
                  <option value="">-- Pilih Cabang --</option>
                  {branches.map((b: any) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-zinc-700">Tanggal Mulai</label>
                <input
                  type="date"
                  value={branchStartDate}
                  onChange={(e) => setBranchStartDate(e.target.value)}
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-zinc-700">Tanggal Selesai</label>
                <input
                  type="date"
                  value={branchEndDate}
                  onChange={(e) => setBranchEndDate(e.target.value)}
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-zinc-700">Tipe Pengecualian</label>
              <select
                value={overrideType}
                onChange={(e) => setOverrideType(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-bold text-xs"
                required
              >
                <option value="Holiday">Hari Libur (Cabang Tutup)</option>
                <option value="Workday">Hari Kerja (Masuk Khusus)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-zinc-700">Catatan Pengecualian</label>
              <textarea
                value={branchNotes}
                onChange={(e) => setBranchNotes(e.target.value)}
                placeholder="Misalnya: Libur darurat banjir, cuti bersama internal..."
                rows={3}
                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
              />
            </div>
          </div>

          <div className="px-6 py-4 border-t border-zinc-100 bg-zinc-50 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
            >
              Terapkan Pengecualian
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
