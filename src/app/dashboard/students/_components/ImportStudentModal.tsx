"use client";

import { useState, useEffect } from "react";
import { UploadCloud, Download, CheckCircle2, AlertCircle, RefreshCw, FileText } from "lucide-react";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { studentService, systemService } from "@/services";
import { ImportBatchItem } from "@/types";
import { useImportStudentsMutation } from "@/hooks/mutations/useStudentMutations";
import { getErrorMessage } from "@/lib/utils";

interface ImportStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function ImportStudentModal({
  isOpen,
  onClose,
  onSuccess,
}: ImportStudentModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Polling state
  const [activeBatch, setActiveBatch] = useState<ImportBatchItem | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  // Reset state on modal close
  useEffect(() => {
    if (!isOpen) {
      setSelectedFile(null);
      setIsUploading(false);
      setErrorMsg("");
      setActiveBatch(null);
      setIsPolling(false);
    }
  }, [isOpen]);

  // Polling effect for import status
  useEffect(() => {
    if (!isPolling || !activeBatch?.id) return;

    let isMounted = true;
    const interval = setInterval(async () => {
      try {
        const res = await systemService.getImportStatus(activeBatch.id);
        if (!isMounted) return;

        const batchData = res.data?.data || res.data;
        if (batchData) {
          setActiveBatch(batchData);
          if (batchData.status === "completed" || batchData.status === "failed") {
            setIsPolling(false);
            if (batchData.status === "completed") {
              onSuccess?.();
            }
          }
        }
      } catch (err) {
        console.error("Gagal polling status impor:", err);
      }
    }, 2000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isPolling, activeBatch?.id, onSuccess]);

  const handleDownloadTemplate = async () => {
    try {
      setIsDownloadingTemplate(true);
      const res = await studentService.downloadImportTemplate();
      const blob = new Blob([res.data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "student_import_template.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Gagal mengunduh template:", err);
      setErrorMsg("Gagal mengunduh template Excel. Silakan coba lagi.");
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setErrorMsg("");
    }
  };

  const importStudentsMutation = useImportStudentsMutation();

  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      setErrorMsg("Pilih berkas Excel (.xlsx / .csv) terlebih dahulu.");
      return;
    }

    try {
      setIsUploading(true);
      setErrorMsg("");
      const res = await importStudentsMutation.mutateAsync(selectedFile);
      const batchData = res?.data || res;
      if (batchData && (batchData as ImportBatchItem).id) {
        setActiveBatch(batchData as ImportBatchItem);
        setIsPolling(true);
      } else {
        onSuccess?.();
        onClose();
      }
    } catch (err: unknown) {
      console.error("Gagal impor siswa:", err);
      setErrorMsg(getErrorMessage(err));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Impor Massal Data Siswa (Excel/CSV)"
      size="lg"
      isSubmitting={isUploading || isPolling}
    >
      <div className="space-y-5">
        {/* Template Download Option */}
        <div className="rounded-md border border-border bg-bg p-4 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h4 className="text-xs font-bold uppercase tracking-[0.03em] text-navy flex items-center gap-1.5">
              <FileText size={16} className="text-primary" />
              Template Format Impor
            </h4>
            <p className="text-xs text-text-muted">
              Unduh template Excel resmi untuk mengisi data NIS, Nama, Email, Password, dan Kelas siswa.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadTemplate}
            isLoading={isDownloadingTemplate}
            className="shrink-0 gap-1.5"
          >
            <Download size={14} />
            Unduh Template
          </Button>
        </div>

        {/* Upload State / Polling Progress */}
        {activeBatch ? (
          <div className="space-y-4 rounded-md border border-border p-5 bg-white">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="text-xs font-bold uppercase tracking-[0.03em] text-navy flex items-center gap-2">
                {isPolling && <RefreshCw size={14} className="animate-spin text-primary" />}
                Status Impor: <span className="font-mono text-primary">{activeBatch.status}</span>
              </span>
              <span className="text-xs text-text-muted font-mono">{activeBatch.filename}</span>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-navy">
                <span>Progress Pengolahan Data</span>
                <span>{activeBatch.processed_rows} / {activeBatch.total_rows || "?"} Baris</span>
              </div>
              <div className="w-full bg-bg rounded-full h-2.5 overflow-hidden">
                <div 
                  className="bg-primary h-2.5 rounded-full transition-all duration-300"
                  style={{
                    width: `${activeBatch.total_rows > 0 ? Math.round((activeBatch.processed_rows / activeBatch.total_rows) * 100) : 10}%`
                  }}
                ></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded bg-[#E7F7EF] p-2.5 border border-[#1FA971]/20">
                <span className="block font-medium text-[#1FA971]">Berhasil Diimpor</span>
                <span className="text-lg font-bold font-mono text-[#1FA971]">{activeBatch.successful_rows} Siswa</span>
              </div>
              <div className="rounded bg-[#FBEAEA] p-2.5 border border-danger/20">
                <span className="block font-medium text-danger">Gagal / Error</span>
                <span className="text-lg font-bold font-mono text-danger">{activeBatch.failed_rows} Baris</span>
              </div>
            </div>

            {activeBatch.status === "completed" && (
              <div className="flex items-center gap-2 text-xs font-bold text-success pt-2">
                <CheckCircle2 size={16} />
                Proses impor data siswa selesai sepenuhnya!
              </div>
            )}
          </div>
        ) : (
          /* File Selector */
          <div className="space-y-3">
            <label className="block text-xs font-medium uppercase tracking-[0.03em] text-text-muted">
              Pilih Berkas Excel / CSV (.xlsx, .xls, .csv)
            </label>
            <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition bg-white">
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
                id="student-import-input"
              />
              <label htmlFor="student-import-input" className="cursor-pointer block space-y-2">
                <UploadCloud size={32} className="mx-auto text-primary" />
                <span className="block text-sm font-bold text-navy">
                  {selectedFile ? selectedFile.name : "Klik untuk memilih file Excel data siswa"}
                </span>
                <span className="block text-xs text-text-muted">
                  Ukuran maksimal berkas: 10MB
                </span>
              </label>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="rounded bg-[#FBEAEA] border border-danger/20 p-3 text-xs text-danger flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* Modal Actions */}
        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <Button variant="ghost" onClick={onClose} disabled={isUploading || isPolling}>
            {activeBatch?.status === "completed" ? "Tutup" : "Batal"}
          </Button>
          {!activeBatch && (
            <Button
              variant="solid"
              onClick={handleUploadSubmit}
              isLoading={isUploading}
              disabled={!selectedFile}
            >
              Mulai Impor Siswa
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
