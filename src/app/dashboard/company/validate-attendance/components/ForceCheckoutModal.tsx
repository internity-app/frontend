"use client";

import React from "react";
import { AlertTriangle, X } from "lucide-react";
import Button from "@/components/ui/Button";

import { Attendance } from "@/types";

interface ForceCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  selectedAttendance: Attendance | null;
  forceCheckoutTime: string;
  setForceCheckoutTime: (val: string) => void;
  notes: string;
  setNotes: (val: string) => void;
  isPending: boolean;
}

export default function ForceCheckoutModal({
  isOpen,
  onClose,
  onSubmit,
  selectedAttendance,
  forceCheckoutTime,
  setForceCheckoutTime,
  notes,
  setNotes,
  isPending
}: ForceCheckoutModalProps) {
  if (!isOpen || !selectedAttendance) return null;

  return (
    <div 
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150 cursor-pointer"
    >
      <div className="w-full max-w-md bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 cursor-default">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
          <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2 text-red-600">
            <AlertTriangle size={18} className="shrink-0" />
            Force Check-Out Manual
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="p-6 space-y-4">
            <div className="bg-red-50/50 border border-red-200 rounded-lg p-3 text-red-800 text-sm">
              Siswa <strong>{selectedAttendance.internshipPlacement?.student?.user?.full_name}</strong> terdeteksi belum melakukan absen keluar kemarin.
            </div>

            <div className="space-y-1.5">
              <label htmlFor="force_checkout_time" className="text-sm font-semibold text-zinc-700 block">Jam Pulang Kemarin</label>
              <input
                type="time"
                id="force_checkout_time"
                value={forceCheckoutTime}
                onChange={(e) => setForceCheckoutTime(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm md:text-base text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
                required
              />
              <p className="text-sm text-zinc-400 leading-normal">
                * Masukkan jam pulang riil siswa kemarin secara manual.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="force_notes" className="text-sm font-semibold text-zinc-700 block">Alasan / Catatan</label>
              <textarea
                id="force_notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Alasan pengisian paksa (misal: Siswa HP mati/lupa)..."
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm md:text-base text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 min-h-[80px]"
                required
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
              className="bg-red-600 hover:bg-red-700 text-white border-red-600"
              disabled={isPending}
              isLoading={isPending}
            >
              Force Check-Out
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
