import React from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Globe, UserCog, RefreshCw } from "lucide-react";
import { CompanyBranch } from "@/types";
import { useSchoolCompanyDetailQuery } from "@/hooks/queries/company/companiesQueries";

interface CompanyDetailModalProps {
  companyId: number | null;
  onClose: () => void;
}

export function CompanyDetailModal({ companyId, onClose }: CompanyDetailModalProps) {
  const { data: company, isLoading } = useSchoolCompanyDetailQuery(companyId, Boolean(companyId));

  const getStatusLabel = (status?: string) => {
    const st = status || "Pending";
    if (st === "Active") return "Perusahaan Aktif";
    return st;
  };

  return (
    <Modal
      isOpen={companyId !== null}
      onClose={onClose}
      title="Detail Mitra Industri"
      size="lg"
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-10 text-slate-500 gap-2">
          <RefreshCw size={24} className="animate-spin text-teal-internity" />
          <span className="text-xs font-medium">Memuat detail...</span>
        </div>
      ) : company ? (
        <div className="space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="border-b border-slate-200 pb-3">
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Nama Perusahaan</span>
            <h3 className="text-lg font-bold text-navy-internity">{company.name}</h3>
          </div>

          <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-sm">
            <div>
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Email Kantor Pusat</span>
              <span className="font-semibold text-navy-internity font-mono truncate block" title={company.email || undefined}>
                {company.email || "-"}
              </span>
            </div>
            <div>
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Situs Web Resmi</span>
              {company.website ? (
                <a
                  href={company.website.startsWith("http") ? company.website : `https://${company.website}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-navy-internity hover:underline flex items-center gap-1 mt-0.5"
                >
                  <Globe size={13} className="text-slate-500" />
                  {company.website}
                </a>
              ) : (
                <span className="text-slate-500 italic mt-0.5 block">-</span>
              )}
            </div>

            <div>
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Kuota Penerimaan</span>
              <span className="font-bold text-navy-internity text-sm block mt-0.5">
                {company.student_quota} Siswa
              </span>
            </div>
            <div>
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Status Kemitraan</span>
              <div className="mt-1">
                <Badge variant={company.partnership_status === "Active" ? "success" : company.partnership_status === "Pending" ? "warning" : "neutral"}>
                  {getStatusLabel(company.partnership_status)}
                </Badge>
              </div>
            </div>

            <div className="col-span-2">
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Admin Utama Perusahaan</span>
              <div className="mt-1 p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-blue-700/10 text-blue-700 flex items-center justify-center shrink-0">
                  <UserCog size={16} />
                </div>
                {company.admin_supervisor ? (
                  <div>
                    <div className="font-bold text-navy-internity text-sm">{company.admin_supervisor.full_name || "-"}</div>
                    <div className="text-xs text-slate-500 font-mono">{company.admin_supervisor.email || "-"}</div>
                  </div>
                ) : (
                  <span className="text-sm text-slate-500 italic">Belum ada admin utama</span>
                )}
              </div>
            </div>

            {company.branches && company.branches.length > 0 && (
              <div className="col-span-2 border-t border-slate-200 pt-3">
                <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Cabang Perusahaan ({company.branches.length})</span>
                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                  {company.branches.map((b: CompanyBranch) => (
                    <div key={b.id} className="p-2 bg-slate-50 border border-slate-200 rounded flex flex-col justify-between items-start text-xs">
                      <span className="font-bold text-navy-internity">{b.name}</span>
                      <span className="text-slate-500 font-mono">{b.address || "Tidak ada detail alamat"}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end pt-4 border-t border-slate-200">
            <Button variant="outline" size="sm" onClick={onClose}>
              Tutup
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
