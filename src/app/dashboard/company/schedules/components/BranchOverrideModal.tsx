"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

import { CompanyBranch } from "@/types";

interface BranchOverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  selectedBranchId: string;
  setSelectedBranchId: (val: string) => void;
  branches: CompanyBranch[];
  targetBranch: CompanyBranch | undefined;
  editingOverrideId?: number | null;
  branchStartDate: string;
  setBranchStartDate: (val: string) => void;
  branchEndDate: string;
  setBranchEndDate: (val: string) => void;
  overrideType: string;
  setOverrideType: (val: string) => void;
  branchNotes: string;
  setBranchNotes: (val: string) => void;
  isSubmitting?: boolean;
}

export default function BranchOverrideModal({
  isOpen,
  onClose,
  onSubmit,
  selectedBranchId,
  setSelectedBranchId,
  branches,
  targetBranch,
  editingOverrideId,
  branchStartDate,
  setBranchStartDate,
  branchEndDate,
  setBranchEndDate,
  overrideType,
  setOverrideType,
  branchNotes,
  setBranchNotes,
  isSubmitting = false
}: BranchOverrideModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingOverrideId ? "Edit Pengecualian Kalender Cabang" : "Pengecualian Kalender Cabang"}
      size="md"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={onSubmit} className="space-y-4 pt-2">
        {selectedBranchId ? (
          <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 space-y-1">
            <div className="text-xs font-bold text-zinc-400 uppercase">Cabang Terpilih</div>
            <div className="text-sm font-bold text-zinc-800">
              {targetBranch?.name || "Kantor Cabang"}
            </div>
            {targetBranch?.holiday_policy && (
              <div className="text-xs text-zinc-500 font-medium">
                Kebijakan: {targetBranch?.holiday_policy}
              </div>
            )}
          </div>
        ) : (
          <Select
            label="Pilih Kantor Cabang *"
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Kantor Cabang --" },
              ...branches.map((b: CompanyBranch) => ({
                value: String(b.id),
                label: b.name
              }))
            ]}
            required
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Tanggal Mulai *"
            type="date"
            value={branchStartDate}
            onChange={(e) => setBranchStartDate(e.target.value)}
            required
          />
          <Input
            label="Tanggal Selesai *"
            type="date"
            value={branchEndDate}
            onChange={(e) => setBranchEndDate(e.target.value)}
            required
          />
        </div>

        <Select
          label="Tipe Pengecualian *"
          value={overrideType}
          onChange={(e) => setOverrideType(e.target.value)}
          options={[
            { value: "Holiday", label: "Hari Libur (Cabang Tutup)" },
            { value: "Workday", label: "Hari Kerja Khusus (Masuk)" }
          ]}
          required
        />

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider">
            Catatan / Alasan Pengecualian
          </label>
          <textarea
            value={branchNotes}
            onChange={(e) => setBranchNotes(e.target.value)}
            placeholder="Misalnya: Libur darurat banjir, cuti bersama internal..."
            rows={3}
            className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none transition focus:border-zinc-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-zinc-100">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="solid"
            isLoading={isSubmitting}
          >
            Terapkan Pengecualian
          </Button>
        </div>
      </form>
    </Modal>
  );
}
