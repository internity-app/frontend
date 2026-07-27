"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

import { InternshipPlacement } from "@/types";

interface PlacementDetailModalProps {
  placement: InternshipPlacement | null;
  onClose: () => void;
}

export default function PlacementDetailModal({ placement, onClose }: PlacementDetailModalProps) {
  if (!placement) return null;

  const translateStatus = (status: string) => {
    switch (status) {
      case "Active": return "Aktif";
      case "Completed": return "Selesai";
      case "Draft": return "Draft";
      case "Cancelled": return "Batal";
      case "Failed": return "Gagal";
      default: return status || "-";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Active": return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Completed": return "bg-blue-50 text-blue-700 border-blue-200";
      case "Draft": return "bg-zinc-100 text-zinc-600 border-zinc-200";
      case "Cancelled": return "bg-amber-50 text-amber-700 border-amber-200";
      case "Failed": return "bg-red-50 text-red-700 border-red-200";
      default: return "bg-zinc-100 text-zinc-600 border-zinc-200";
    }
  };

  const getPlacementTypeLabel = (type?: string | null) => {
    switch (type) {
      case "Industry": return "Industri (DUDI)";
      case "Entrepreneurship": return "Wirausaha";
      default: return type || "-";
    }
  };

  return (
    <Modal
      isOpen={!!placement}
      onClose={onClose}
      title="Detail Penempatan Siswa"
    >
      <div className="space-y-4">
        <div className="border-b border-zinc-100 pb-4">
          <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Nama Siswa / NIS</span>
          <h3 className="text-lg font-bold text-zinc-950">{placement.student?.full_name || "Siswa"}</h3>
          <span className="text-sm text-zinc-500 font-mono">NIS: {placement.student?.student_number}</span>
        </div>

        <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-sm">
          <div>
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tipe Penempatan</span>
            <span className={`inline-flex rounded border px-2 py-0.5 mt-0.5 text-xs font-bold ${
              placement.placement_type === "Industry" 
                ? "bg-blue-50 text-blue-700 border-blue-200" 
                : "bg-purple-50 text-purple-700 border-purple-200"
            }`}>
              {getPlacementTypeLabel(placement.placement_type)}
            </span>
          </div>
          <div>
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Status Penempatan</span>
            <span className="mt-0.5 block">
              {placement.status === "Active" ? (
                <Badge variant="success">{translateStatus(placement.status)}</Badge>
              ) : placement.status === "Completed" ? (
                <Badge variant="neutral">{translateStatus(placement.status)}</Badge>
              ) : placement.status === "Failed" ? (
                <Badge variant="danger">{translateStatus(placement.status)}</Badge>
              ) : (
                <Badge variant="warning">{translateStatus(placement.status)}</Badge>
              )}
            </span>
          </div>

          <div className="col-span-2 border-t border-zinc-100 pt-3">
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tempat PKL / Perusahaan</span>
            {placement.company ? (
              <div className="mt-0.5">
                <span className="font-bold text-zinc-800 text-base block">{placement.company.name}</span>
                {placement.company_branch && (
                  <span className="text-xs text-zinc-500 block mt-0.5">Cabang: {placement.company_branch.name}</span>
                )}
              </div>
            ) : (
              <span className="text-zinc-400 italic mt-0.5 block">Bukan Industri / Wirausaha</span>
            )}
          </div>

          <div className="col-span-2 border-t border-zinc-100 pt-3 grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Periode PKL</span>
              <span className="font-semibold text-zinc-800">{placement.internship_period?.name || "-"}</span>
            </div>
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Template Sidang (Sekolah)</span>
              <span className="font-semibold text-zinc-800">{placement.school_assessment_template?.name || placement.assessment_template?.name || "-"}</span>
            </div>
          </div>

          <div className="col-span-2 border-t border-zinc-100 pt-3 grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Guru Pembimbing</span>
              <span className="font-semibold text-zinc-800">{((placement.school_supervisor as Record<string, unknown> | null)?.full_name as string) ?? "-"}</span>
            </div>
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Pembimbing Lapangan (DUDI)</span>
              <span className="font-semibold text-zinc-800">{((placement.company_supervisor as Record<string, unknown> | null)?.full_name as string) ?? "-"}</span>
            </div>
          </div>

          <div className="col-span-2 border-t border-zinc-100 pt-3 grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Mulai PKL</span>
              <span className="font-semibold text-zinc-800 font-mono">
                {placement.start_date ? new Date(placement.start_date).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-"}
              </span>
            </div>
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Selesai PKL</span>
              <span className="font-semibold text-zinc-800 font-mono">
                {placement.end_date ? new Date(placement.end_date).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-"}
              </span>
            </div>
          </div>

          {placement.notes && (
            <div className="col-span-2 border-t border-zinc-100 pt-3">
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Catatan Penempatan</span>
              <p className="mt-1 text-sm text-zinc-600 bg-zinc-50 p-2.5 rounded border border-zinc-200 whitespace-pre-line leading-relaxed">
                {placement.notes}
              </p>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-zinc-100 flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="cursor-pointer"
          >
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}
