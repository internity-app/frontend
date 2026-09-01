"use client";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Download, Loader2, ExternalLink } from "lucide-react";
import { useExportDocumentationsMutation, useExportStudentSummaryMutation } from "@/hooks/mutations/usePlacementMutations";
import { usePlacementDetailQuery } from "@/hooks/queries/usePlacementQueries";
import { useStudentDocumentationsQuery } from "@/hooks/queries/useDocumentationQueries";
import { getStorageUrl } from "@/lib/utils";

interface PlacementDetailModalProps {
  placementId: number | null;
  onClose: () => void;
}

export default function PlacementDetailModal({ placementId, onClose }: PlacementDetailModalProps) {
  const exportDocMutation = useExportDocumentationsMutation();
  const exportSummaryMutation = useExportStudentSummaryMutation();
  const { data: placement, isLoading } = usePlacementDetailQuery(placementId);
  const { data: docsQueryResult, isLoading: isDocsLoading } = useStudentDocumentationsQuery(
    { internship_placement_id: placementId || 0, per_page: 50 },
    { enabled: Boolean(placementId) }
  );

  if (!placementId) return null;

  const translateStatus = (status: string) => {
    switch (status) {
      case "Active": return "Aktif PKL";
      case "Completed": return "Selesai PKL";
      case "Draft": return "Draf";
      case "Pending": return "Menunggu Persetujuan Perusahaan";
      case "Cancelled": return "Dibatalkan";
      case "Dropped": return "Putus PKL";
      default: return status || "-";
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
      isOpen={!!placementId}
      onClose={onClose}
      title="Detail Penempatan Siswa"
    >
      <div className="space-y-4">
        {isLoading || !placement ? (
          <div className="flex justify-center items-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-teal" />
          </div>
        ) : (
          <>
            <div className="border-b border-border pb-4">
          <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Nama Siswa / NIS</span>
          <h3 className="text-lg font-bold text-navy">{placement.student?.full_name || "Siswa"}</h3>
          <span className="text-sm text-text-muted font-mono">NIS: {placement.student?.student_number}</span>
        </div>

        <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-sm">
          <div>
            <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Tipe Penempatan</span>
            <span className={`inline-flex rounded border px-2 py-0.5 mt-0.5 text-xs font-bold ${
              placement.placement_type === "Industry" 
                ? "bg-bg text-teal border-teal/20" 
                : "bg-bg text-navy border-border"
            }`}>
              {getPlacementTypeLabel(placement.placement_type)}
            </span>
          </div>
          <div>
            <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Status Penempatan</span>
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

          <div className="col-span-2 border-t border-border pt-3">
            <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Perusahaan</span>
            {placement.company ? (
              <div className="mt-0.5">
                <span className="font-bold text-navy text-base block">{placement.company.name}</span>
                {placement.company_branch && (
                  <span className="text-xs text-text-muted block mt-0.5">Cabang: {placement.company_branch.name}</span>
                )}
              </div>
            ) : (
              <span className="text-text-muted italic mt-0.5 block">Bukan PKL Di Perusahaan</span>
            )}
          </div>

          <div className="col-span-2 border-t border-border pt-3 grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Periode PKL</span>
              <span className="font-semibold text-navy">{placement.internship_period?.name || "-"}</span>
            </div>
            <div>
              <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Template Sidang (Sekolah)</span>
              <span className="font-semibold text-navy">{placement.school_assessment_template?.name || placement.assessment_template?.name || "-"}</span>
            </div>
          </div>

          <div className="col-span-2 border-t border-border pt-3 grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Pembimbing Sekolah</span>
              <span className="font-semibold text-navy">{placement.school_supervisor?.full_name ?? placement.school_supervisor?.employee_number ?? "-"}</span>
            </div>
            <div>
              <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Pembimbing Industri</span>
              <span className="font-semibold text-navy">{placement.company_supervisor?.full_name ?? placement.company_supervisor?.phone_number ?? "-"}</span>
            </div>
          </div>

          <div className="col-span-2 border-t border-border pt-3 grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Tanggal Mulai PKL</span>
              <span className="font-semibold text-navy font-mono">
                {placement.start_date ? new Date(placement.start_date).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-"}
              </span>
            </div>
            <div>
              <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Tanggal Selesai PKL</span>
              <span className="font-semibold text-navy font-mono">
                {placement.end_date ? new Date(placement.end_date).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-"}
              </span>
            </div>
          </div>

          {placement.notes && (
            <div className="col-span-2 border-t border-border pt-3">
              <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Catatan Penempatan</span>
              <p className="mt-1 text-sm text-navy bg-bg p-2.5 rounded border border-border whitespace-pre-line leading-relaxed">
                {placement.notes}
              </p>
            </div>
          )}

          {/* Berkas Dokumentasi PKL */}
          <div className="col-span-2 border-t border-border pt-3">
            <span className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-2">Berkas Dokumentasi PKL</span>
            {isDocsLoading ? (
              <div className="flex items-center gap-2 text-xs text-text-muted py-1">
                <Loader2 size={12} className="animate-spin text-teal" />
                <span>Memuat berkas dokumentasi...</span>
              </div>
            ) : !docsQueryResult?.data || docsQueryResult.data.length === 0 ? (
              <p className="text-xs text-text-muted italic py-1">Siswa belum mengunggah berkas dokumentasi.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {docsQueryResult.data.map((doc) => (
                  <div key={doc.id} className="flex justify-between items-center gap-3 p-2 bg-bg rounded border border-border">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-xs text-navy truncate block max-w-[200px]" title={doc.title}>
                          {doc.title}
                        </span>
                        <span className={`inline-flex rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                          doc.category === "Report" ? "bg-green-50 text-green-700 border-green-200" :
                          doc.category === "Presentation" ? "bg-amber-50 text-amber-700 border-amber-200" :
                          doc.category === "Event" ? "bg-blue-50 text-blue-700 border-blue-200" :
                          "bg-gray-50 text-gray-700 border-gray-200"
                        }`}>
                          {doc.category === "Report" ? "Laporan" :
                           doc.category === "Presentation" ? "Presentasi" :
                           doc.category === "Event" ? "Kegiatan" : "Aktivitas"}
                        </span>
                      </div>
                      {doc.description && (
                        <p className="text-[10px] text-text-muted line-clamp-1" title={doc.description}>
                          {doc.description}
                        </p>
                      )}
                    </div>
                    {doc.attachment && (
                      <a
                        href={getStorageUrl(doc.attachment.file_path)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-blue hover:underline whitespace-nowrap"
                      >
                        <ExternalLink size={11} />
                        Lihat Berkas
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-border flex justify-between items-center flex-wrap gap-3">
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => exportDocMutation.mutateAsync({ internship_placement_id: placement.id })}
              disabled={exportDocMutation.isPending}
              className="flex items-center gap-1.5"
            >
              {exportDocMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              Dokumentasi (ZIP)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => exportSummaryMutation.mutateAsync(placement.student_id)}
              disabled={exportSummaryMutation.isPending}
              className="flex items-center gap-1.5"
            >
              {exportSummaryMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              Laporan Nilai (PDF)
            </Button>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="cursor-pointer"
          >
            Tutup
            </Button>
          </div>
        </>
        )}
      </div>
    </Modal>
  );
}
