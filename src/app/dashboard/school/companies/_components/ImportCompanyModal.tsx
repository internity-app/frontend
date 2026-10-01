"use client";

import { useState, useEffect } from "react";
import { UploadCloud, Download, CheckCircle2, RefreshCw, FileText } from "lucide-react";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { ImportBatchItem } from "@/types";
import { useDownloadCompanyTemplateMutation, useImportCompaniesMutation } from '@/hooks/mutations/company/companiesMutations';
import { useImportStatusQuery } from "@/hooks/queries/system/importsQueries";
import { useAuthStore } from "@/stores/useAuthStore";
import Select from "@/components/ui/Select";
import { useSchoolProfileQuery } from "@/hooks/queries/school/profileQueries";
import { ROLE_IDS } from "@/constants";

interface ImportCompanyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ImportCompanyModal({
  isOpen,
  onClose,
  onSuccess,
}: ImportCompanyModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [batchId, setBatchId] = useState<number | string | null>(null);
  const [initialBatch, setInitialBatch] = useState<ImportBatchItem | null>(null);
  const [duplicateStrategy, setDuplicateStrategy] = useState("skip");

  const { hasRole } = useAuthStore();
  const isSuperAdmin = hasRole(ROLE_IDS.SUPER_ADMIN);
  const { data: schoolProfile } = useSchoolProfileQuery();

  const downloadTemplateMutation = useDownloadCompanyTemplateMutation();
  const importCompaniesMutation = useImportCompaniesMutation();
  const { data: polledBatch } = useImportStatusQuery(batchId, { school_id: isSuperAdmin ? schoolProfile?.id : undefined }, Boolean(batchId));

  const activeBatch = polledBatch || initialBatch;

  useEffect(() => {
    if (activeBatch?.status === "completed") {
      onSuccess?.();
    }
  }, [activeBatch?.status, onSuccess]);

  const isPolling = Boolean(
    batchId &&
    activeBatch &&
    activeBatch.status !== "completed" &&
    activeBatch.status !== "failed"
  );

  if (!isOpen && (selectedFile || isUploading || initialBatch || batchId)) {
    setSelectedFile(null);
    setIsUploading(false);
    setInitialBatch(null);
    setBatchId(null);
  }

  const handleDownloadTemplate = async () => {
    try {
      await downloadTemplateMutation.mutateAsync();
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      return;
    }

    try {
      setIsUploading(true);
      const payload = { 
        file: selectedFile,
        duplicateStrategy,
        schoolId: isSuperAdmin ? schoolProfile?.id : undefined 
      };
      const res = await importCompaniesMutation.mutateAsync(payload);
      const actualBatch = res?.data;
      if (actualBatch && actualBatch.id) {
        setInitialBatch(actualBatch);
        setBatchId(actualBatch.id);
      } else {
        onSuccess?.();
        onClose();
      }
    } catch {
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Impor Massal Data Perusahaan (Excel/CSV)"
      size="lg"
      isSubmitting={isUploading || isPolling}
    >
      <div className="space-y-5">
        <div className="rounded-md border border-slate-200 bg-slate-50 p-4 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy-internity flex items-center gap-1.5">
              <FileText size={16} className="text-teal-internity" />
              Template Format Impor
            </h4>
            <p className="text-xs text-slate-500">
              Unduh template Excel resmi untuk mengisi data Nama, Email, dan informasi perusahaan.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadTemplate}
            isLoading={downloadTemplateMutation.isPending}
            className="shrink-0 gap-1.5"
          >
            <Download size={14} />
            Unduh Template
          </Button>
        </div>

        {activeBatch ? (
          <div className="space-y-4 rounded-md border border-slate-200 p-5 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-navy-internity flex items-center gap-2">
                {isPolling && <RefreshCw size={14} className="animate-spin text-teal-internity" />}
                Status Impor: <span className="font-mono text-teal-internity">{activeBatch.status}</span>
              </span>
              <span className="text-xs text-slate-500 font-mono" title={activeBatch.file_path || "File"}>
                {activeBatch.file_path ? activeBatch.file_path.split("/").pop() : "File"}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-navy-internity">
                <span>Progress Pengolahan Data</span>
                <span className="font-mono">{activeBatch.processed_rows} / {activeBatch.total_rows || "?"} Baris</span>
              </div>
              <div className="w-full bg-slate-50 rounded-full h-2.5 overflow-hidden">
                <div 
                  className="bg-teal-internity h-2.5 rounded-full transition-all duration-300"
                  style={{
                    width: `${activeBatch.total_rows > 0 ? Math.round((activeBatch.processed_rows / activeBatch.total_rows) * 100) : 10}%`
                  }}
                ></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded bg-teal-internity/10 p-2.5 border border-teal-internity/20">
                <span className="block font-medium text-teal-internity">Berhasil Diimpor</span>
                <span className="text-lg font-bold font-mono text-teal-internity">{activeBatch.success_count} Perusahaan</span>
              </div>
              <div className="rounded bg-red-600/10 p-2.5 border border-red-600/20">
                <span className="block font-medium text-red-600">Gagal / Error</span>
                <span className="text-lg font-bold font-mono text-red-600">{activeBatch.failed_count} Baris</span>
              </div>
            </div>

            {activeBatch.status === "completed" && (
              <div className="flex items-center gap-2 text-xs font-bold text-teal-internity pt-2">
                <CheckCircle2 size={16} />
                Proses impor data Perusahaan selesai sepenuhnya!
              </div>
            )}

            {activeBatch.error_logs && activeBatch.error_logs.length > 0 && (
              <div className="space-y-2 pt-2">
                <span className="text-xs font-bold text-red-600">Log Gagal (Maksimal 10 Baris Tampil):</span>
                  <div className="max-h-40 overflow-y-auto rounded border border-red-600/20 bg-red-600/5 text-xs text-red-600">
                    <Table>
                      <TableHeader className="bg-red-600/10 sticky top-0">
                        <TableRow className="border-red-600/20 hover:bg-transparent">
                          <TableHead className="p-2 font-medium w-16 text-red-600 h-auto">Baris</TableHead>
                          <TableHead className="p-2 font-medium text-red-600 h-auto">Alasan Gagal</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {activeBatch.error_logs.slice(0, 10).map((log, idx) => (
                          <TableRow key={idx} className="border-t border-red-600/10 hover:bg-red-600/10">
                            <TableCell className="p-2 font-mono align-top">#{log.row}</TableCell>
                            <TableCell className="p-2 align-top">{log.error}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {activeBatch.error_logs.length > 10 && (
                    <div className="p-2 text-center border-t border-red-600/10 italic opacity-75">
                      ...dan {activeBatch.error_logs.length - 10} baris lainnya gagal.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-3">
              <label className="block text-xs font-medium uppercase tracking-wider text-slate-500">
                Pilih Berkas Excel / CSV (.xlsx, .xls, .csv)
              </label>
              <div className="border-2 border-dashed border-slate-200 rounded-lg p-6 text-center hover:border-teal-internity transition bg-white">
                <Input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileChange}
                  className="hidden"
                  id="Company-import-input"
                />
                <label htmlFor="Company-import-input" className="cursor-pointer block space-y-2">
                  <UploadCloud size={32} className="mx-auto text-teal-internity" />
                  <span className="block text-sm font-bold text-navy-internity">
                    {selectedFile ? selectedFile.name : "Klik untuk memilih file Excel data Perusahaan"}
                  </span>
                  <span className="block text-xs text-slate-500">
                    Ukuran maksimal berkas: 10MB
                  </span>
                </label>
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-medium uppercase tracking-wider text-slate-500">
                Strategi Duplikasi Data
              </label>
              <Select 
                value={duplicateStrategy} 
                onChange={(e) => setDuplicateStrategy(e.target.value)}
                className="w-full text-sm"
                options={[
                  { value: "skip", label: "Lewati (Abaikan data ganda)" },
                  { value: "overwrite", label: "Timpa (Perbarui data yang sudah ada)" }
                ]}
              />
              <p className="text-[11px] text-slate-500">
                Jika sistem mendeteksi nama atau email perusahaan yang sama, data tersebut akan dilewati atau ditimpa sesuai dengan pilihan Anda.
              </p>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <Button variant="ghost" onClick={onClose} disabled={isUploading || isPolling}>
            {activeBatch?.status === "completed" ? "Tutup" : "Batal"}
          </Button>
          {!activeBatch && (
            <Button
              variant="teal-internity"
              onClick={handleUploadSubmit}
              isLoading={isUploading}
              disabled={!selectedFile}
            >
              Mulai Impor Perusahaan
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}


