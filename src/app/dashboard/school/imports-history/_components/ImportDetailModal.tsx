"use client";

import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { useImportBatchDetailQuery } from "@/hooks/queries/school/importsTrackingQueries";

interface ImportDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  batchId: number | null;
  schoolId?: number;
}

export default function ImportDetailModal({ isOpen, onClose, batchId, schoolId }: ImportDetailModalProps) {
  const params = schoolId ? { school_id: schoolId } : undefined;
  const { data: batch, isLoading, error } = useImportBatchDetailQuery(batchId, params, isOpen);

  const formatImportType = (type?: string) => {
    if (!type) return "";
    switch (type.toLowerCase()) {
      case "students": return "Siswa";
      case "companies": return "Perusahaan";
      case "placements": return "Penempatan";
      case "users": return "Pengguna";
      default: return type;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={batch ? `Detail Log Import: Data ${formatImportType(batch.type)}` : "Detail Log Import: Memuat..."}
      size="3xl"
    >
      <div className="space-y-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin mb-3 text-teal-internity" />
            <p className="text-sm">Mengambil data log secara detail...</p>
          </div>
        ) : error || !batch ? (
          <div className="flex flex-col items-center justify-center py-12 text-red-500">
            <AlertTriangle className="h-10 w-10 mb-3" />
            <p className="text-sm font-medium">Gagal memuat log detail.</p>
            <Button variant="outline" size="sm" onClick={onClose} className="mt-4">
              Tutup
            </Button>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Baris</span>
                <span className="text-2xl font-black text-navy-internity">{batch.total_rows || 0}</span>
              </div>
              <div className="bg-teal-50/50 border border-teal-100 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-bold text-teal-600 uppercase tracking-wider mb-1">Berhasil</span>
                <span className="text-2xl font-black text-teal-600">{batch.success_count || 0}</span>
              </div>
              <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-1">Dilewati</span>
                <span className="text-2xl font-black text-amber-600">{batch.skipped_count || 0}</span>
              </div>
              <div className="bg-red-50/50 border border-red-100 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-bold text-red-600 uppercase tracking-wider mb-1">Gagal</span>
                <span className="text-2xl font-black text-red-600">{batch.failed_count || 0}</span>
              </div>
            </div>

            {/* Errors List */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-navy-internity flex items-center gap-2">
                <AlertTriangle size={16} className="text-red-500" />
                Rincian Baris Gagal ({batch.error_logs?.length || 0})
              </h3>

              {!batch.error_logs || batch.error_logs.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center flex flex-col items-center justify-center">
                  <CheckCircle2 size={32} className="text-teal-500 mb-3" />
                  <p className="text-sm font-medium text-slate-700">Semua baris berhasil diproses!</p>
                  <p className="text-xs text-slate-500 mt-1">Tidak ada error yang ditemukan pada import ini.</p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto max-h-87.5">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-xs text-slate-500 uppercase font-bold sticky top-0 z-10 shadow-xs">
                        <tr>
                          <th className="px-4 py-3 w-20 text-center border-b border-slate-200">Baris</th>
                          <th className="px-4 py-3 border-b border-slate-200">Pesan Error</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {batch.error_logs.map((err, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="px-4 py-3 text-center font-mono font-bold text-slate-600">
                              #{err.row}
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-red-600 font-medium text-xs">
                                {err.error}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4 mt-4 border-t border-slate-200">
              <Button variant="outline" onClick={onClose}>
                Tutup
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
