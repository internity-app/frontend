"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import { Calendar, Clock, FileText, Wrench, Lightbulb, AlertCircle, CheckCircle2, User, RefreshCw } from "lucide-react";
import Button from "@/components/ui/Button";
import Image from "next/image";
import { useDailyReportDetailQuery } from "@/hooks/queries/useJournalQueries";

interface GuardianJournalDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  journalId: number | null;
}

export function GuardianJournalDetailModal({ isOpen, onClose, journalId }: GuardianJournalDetailModalProps) {
  const { data: journal, isLoading } = useDailyReportDetailQuery(journalId, isOpen && Boolean(journalId));

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Detail Jurnal Harian Anak Binaan" size="lg">
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-12 text-text-muted gap-2">
          <RefreshCw size={24} className="text-teal animate-spin" />
          <p className="text-xs font-medium">Memuat detail jurnal...</p>
        </div>
      ) : !journal ? (
        <div className="p-8 text-center text-text-muted text-xs">
          Data jurnal tidak ditemukan atau telah dihapus.
        </div>
      ) : (
        <div className="space-y-5 p-1">
        {/* Info Siswa */}
        <div className="bg-primary/5 p-3 rounded-md border border-primary/20 flex items-start gap-2.5">
          <User className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div className="text-xs space-y-0.5">
            <p className="text-text-muted">Nama Siswa</p>
            <p className="font-bold text-navy text-sm">
              {journal.student_name ?? "-"}
            </p>
            <p className="text-text-muted font-mono mt-1">
              NIS: {journal.nis ?? "-"} | {journal.class_name ?? "-"} ({journal.major_name ?? "-"})
            </p>
          </div>
        </div>
        
        <div className="flex items-center justify-between p-4 border border-border rounded-lg bg-bg">
          <div>
            <p className="text-xs text-text-muted mb-1 flex items-center gap-1 uppercase font-semibold"><Calendar size={12} /> Tanggal Kegiatan</p>
            <p className="font-bold text-navy text-lg">{journal.report_date}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-text-muted mb-1 flex items-center gap-1 justify-end uppercase font-semibold"><Clock size={12} /> Waktu</p>
            <p className="font-semibold text-navy">{journal.start_time || "-"} s/d {journal.end_time || "-"}</p>
          </div>
        </div>

        <div className="p-4 border border-border rounded-lg bg-white space-y-2">
          <p className="text-xs text-text-muted mb-1 flex items-center gap-1 font-semibold uppercase"><FileText size={12} /> Deskripsi Pekerjaan</p>
          <p className="text-sm text-navy whitespace-pre-wrap leading-relaxed">
            {journal.work_description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 border border-border rounded-lg bg-bg space-y-2">
            <p className="text-xs text-text-muted flex items-center gap-1 font-semibold uppercase"><Wrench size={12} /> Alat & Bahan</p>
            <p className="text-sm text-navy">{journal.tools || "-"}</p>
          </div>
          <div className="p-4 border border-border rounded-lg bg-bg space-y-2">
            <p className="text-xs text-text-muted flex items-center gap-1 font-semibold uppercase"><Lightbulb size={12} /> Keterampilan (Skill)</p>
            <p className="text-sm text-navy">{journal.skills || "-"}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 border border-border rounded-lg bg-danger/5 space-y-2">
            <p className="text-xs text-danger flex items-center gap-1 font-semibold uppercase"><AlertCircle size={12} /> Kendala</p>
            <p className="text-sm text-danger">{journal.obstacles || "-"}</p>
          </div>
          <div className="p-4 border border-border rounded-lg bg-success/5 space-y-2">
            <p className="text-xs text-success flex items-center gap-1 font-semibold uppercase"><CheckCircle2 size={12} /> Solusi</p>
            <p className="text-sm text-success">{journal.solutions || "-"}</p>
          </div>
        </div>

        <div className="flex gap-4 p-4 border border-border rounded-lg bg-bg items-center">
          <div className="flex-1 border-r border-border pr-4">
            <p className="text-xs text-text-muted mb-1">Status Persetujuan</p>
            <Badge
              variant={
                journal.report_status === "Approved" ? "success" :
                journal.report_status === "Rejected" ? "danger" :
                journal.report_status === "Revision" ? "warning" : "neutral"
              }
            >
              {journal.report_status}
            </Badge>
          </div>
          <div className="flex-1 pl-4">
            <p className="text-xs text-text-muted mb-1">Feedback Pembimbing</p>
            {journal.feedback ? (
              <p className="text-sm text-navy font-medium italic">&quot;{journal.feedback}&quot;</p>
            ) : (
              <p className="text-sm text-text-muted italic">Tidak ada feedback.</p>
            )}
          </div>
        </div>

        {journal.attachments && journal.attachments.length > 0 && (
          <div className="p-4 border border-border rounded-lg bg-white space-y-3">
            <p className="text-xs text-text-muted flex items-center gap-1 font-semibold uppercase"><FileText size={12} /> Dokumentasi / Lampiran Foto</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {journal.attachments.map((file) => {
                const fileUrl = `/storage/${file.file_path}`;

                return (
                  <a 
                    key={file.id} 
                    href={fileUrl} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="relative border border-border rounded-lg p-2 bg-bg hover:border-primary transition-all flex flex-col items-center justify-center text-center cursor-pointer group"
                    title="Klik untuk memperbesar gambar"
                  >
                    <Image 
                      src={fileUrl} 
                      alt={file.file_name} 
                      width={100}
                      height={64}
                      className="h-16 w-full object-cover rounded-md mb-1" 
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                        const sibling = (e.target as HTMLElement).nextElementSibling;
                        if (sibling) (sibling as HTMLElement).style.display = 'flex';
                      }}
                    />
                    <div className="hidden h-16 w-full items-center justify-center bg-primary/10 text-primary rounded-md mb-1">
                      <FileText size={24} />
                    </div>
                    <span className="text-[10px] font-medium text-navy truncate w-full px-1" title={file.file_name}>
                      {file.file_name}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        )}
        
        <div className="flex justify-end pt-2">
          <Button variant="outline" onClick={onClose}>
            Tutup
          </Button>
        </div>

      </div>
      )}
    </Modal>
  );
}
