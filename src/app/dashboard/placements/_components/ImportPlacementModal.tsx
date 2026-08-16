"use client";

import { useState, useEffect } from "react";
import { UploadCloud, Download, CheckCircle2, RefreshCw, FileText } from "lucide-react";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { placementService, systemService } from "@/services";
import { ImportBatchItem } from "@/types";
import { useImportPlacementsMutation } from "@/hooks/mutations/usePlacementMutations";
import { toast } from "@/lib/toast";
import { handleSyncExport } from "@/lib/export";
import { getErrorMessage } from "@/lib/utils";

interface ImportPlacementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function ImportPlacementModal({
  isOpen,
  onClose,
  onSuccess,
}: ImportPlacementModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);

  // Polling state
  const [activeBatch, setActiveBatch] = useState<ImportBatchItem | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  // Reset state on modal close
  if (!isOpen && (selectedFile || isUploading || activeBatch || isPolling)) {
    setSelectedFile(null);
    setIsUploading(false);
    setActiveBatch(null);
    setIsPolling(false);
  }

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
              toast.success("Proses impor data penempatan selesai sepenuhnya!");
              onSuccess?.();
            } else {
              // Determine error message from the only error in error_logs or a generic one
              let errMsg = "Terjadi kegagalan saat memproses data impor massal.";
              if (batchData.error_logs && batchData.error_logs.length > 0 && batchData.total_rows === 0) {
                // Usually if total_rows is 0, it means it failed at reading the file entirely.
                errMsg = batchData.error_logs[0].error;
              } else if (batchData.success_count > 0) {
                errMsg = `Proses impor selesai dengan ${batchData.failed_count} data gagal.`;
              }
              toast.error(errMsg);
            }
          }
        }
      } catch {
        // Handled silently during polling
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
      await handleSyncExport({
        triggerExport: () => placementService.downloadImportTemplate(),
        defaultFilename: "template_import_penempatan.xlsx",
        successMessage: "Template impor berhasil diunduh."
      });
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal mengunduh template Excel. Silakan coba lagi."));
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const importPlacementsMutation = useImportPlacementsMutation();

  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      toast.error("Silakan pilih file Excel/CSV terlebih dahulu.");
      return;
    }

    try {
      setIsUploading(true);
      const res = await importPlacementsMutation.mutateAsync(selectedFile);
      const actualBatch = res?.data;
      if (actualBatch && actualBatch.id) {
        setActiveBatch(actualBatch);
        setIsPolling(true);
      } else {
        onSuccess?.();
        onClose();
      }
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Impor Massal Data Penempatan (Excel/CSV)"
      size="lg"
      isSubmitting={isUploading || isPolling}
    >
      <div className="space-y-5">
        {/* Template Download Option */}
        <div className="rounded-md border border-border bg-bg p-4 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy flex items-center gap-1.5">
              <FileText size={16} className="text-teal" />
              Template Format Impor
            </h4>
            <p className="text-xs text-text-muted">
              Unduh template Excel resmi untuk mengisi data penempatan siswa (NIS, Perusahaan, Guru Pembimbing).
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
              <span className="text-xs font-bold uppercase tracking-wider text-navy flex items-center gap-2">
                {isPolling && <RefreshCw size={14} className="animate-spin text-teal" />}
                Status Impor: <span className="font-mono text-teal">{activeBatch.status}</span>
              </span>
              <span className="text-xs text-text-muted font-mono" title={activeBatch.file_path || "File"}>
                {activeBatch.file_path ? activeBatch.file_path.split("/").pop() : "File"}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-navy">
                <span>Progress Pengolahan Data</span>
                <span className="font-mono">{activeBatch.processed_rows} / {activeBatch.total_rows || "?"} Baris</span>
              </div>
              <div className="w-full bg-bg rounded-full h-2.5 overflow-hidden">
                <div 
                  className="bg-teal h-2.5 rounded-full transition-all duration-300"
                  style={{
                    width: `${activeBatch.total_rows > 0 ? Math.round((activeBatch.processed_rows / activeBatch.total_rows) * 100) : 10}%`
                  }}
                ></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded bg-teal/10 p-2.5 border border-teal/20">
                <span className="block font-medium text-teal">Berhasil Diimpor</span>
                <span className="text-lg font-bold font-mono text-teal">{activeBatch.success_count} Data</span>
              </div>
              <div className="rounded bg-danger/10 p-2.5 border border-danger/20">
                <span className="block font-medium text-danger">Gagal / Error</span>
                <span className="text-lg font-bold font-mono text-danger">{activeBatch.failed_count} Baris</span>
              </div>
            </div>

            {activeBatch.status === "completed" && (
              <div className="flex items-center gap-2 text-xs font-bold text-teal pt-2">
                <CheckCircle2 size={16} />
                Proses impor data penempatan selesai sepenuhnya!
              </div>
            )}

            {activeBatch.error_logs && activeBatch.error_logs.length > 0 && (
              <div className="space-y-2 pt-2">
                <span className="text-xs font-bold text-danger">Log Gagal (Maksimal 10 Baris Tampil):</span>
                <div className="max-h-40 overflow-y-auto rounded border border-danger/20 bg-danger/5 text-xs text-danger">
                  <table className="w-full text-left">
                    <thead className="bg-danger/10 sticky top-0">
                      <tr>
                        <th className="p-2 font-medium w-16">Baris</th>
                        <th className="p-2 font-medium">Alasan Gagal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeBatch.error_logs.slice(0, 10).map((log, idx) => (
                        <tr key={idx} className="border-t border-danger/10">
                          <td className="p-2 font-mono align-top">#{log.row}</td>
                          <td className="p-2 align-top">{log.error}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {activeBatch.error_logs.length > 10 && (
                    <div className="p-2 text-center border-t border-danger/10 italic opacity-75">
                      ...dan {activeBatch.error_logs.length - 10} baris lainnya gagal.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* File Selector */
          <div className="space-y-3">
            <label className="block text-xs font-medium uppercase tracking-wider text-text-muted">
              Pilih Berkas Excel / CSV (.xlsx, .xls, .csv)
            </label>
            <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-teal transition bg-white">
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
                id="placement-import-input"
              />
              <label
                htmlFor="placement-import-input"
                className="cursor-pointer flex flex-col items-center justify-center gap-2"
              >
                <div className="w-12 h-12 rounded-full bg-teal/10 flex items-center justify-center text-teal">
                  <UploadCloud size={24} />
                </div>
                <span className="text-sm font-semibold text-navy">Pilih file atau tarik ke sini</span>
                <span className="text-xs text-text-muted">
                  {selectedFile ? <span className="text-teal font-medium">{selectedFile.name}</span> : "Ukuran maksimal 5MB"}
                </span>
              </label>
            </div>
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
              Mulai Impor Penempatan
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
