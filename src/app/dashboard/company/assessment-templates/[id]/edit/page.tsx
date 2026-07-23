"use client";

import React, { useRef, useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";

import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { api } from "@/lib/api";

import { 
  Save, 
  Plus, 
  Trash2, 
  Building2, 
  Layers,
  RefreshCw
} from "lucide-react";

export default function EditCompanyAssessmentTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const templateId = Number(resolvedParams.id);

  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const isSuperAdmin = hasRole("Super Admin");
  const userCompanyId = user?.profile?.company_id ? String(user.profile.company_id) : (user?.company_id ? String(user.company_id) : "");

  // Form States
  const [templateName, setTemplateName] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [items, setItems] = useState<Array<{ id?: number; aspect: string; weight: number }>>([]);

  // Alert State
  
  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "error" as "success" | "info" | "error" });

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "error") => {
    setToast({ open: true, title, msg, type });
  };

  
  
  const canRead = hasRole("Super Admin") || hasPermission("industry-assessments:read");
  const canCreate = hasRole("Super Admin") || hasPermission("industry-assessments:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("industry-assessments:update");
  const canDelete = hasRole("Super Admin") || hasPermission("industry-assessments:delete");

  // Check Write Access
  useEffect(() => {
    if (!authLoading && !canUpdate) {
      router.push("/dashboard/company/assessment-templates");
    }
  }, [authLoading, canUpdate, router]);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Template Penilaian Industri > Sunting Template");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [companiesList, setCompaniesList] = useState<any[]>([]);
  const [templateDetail, setTemplateDetail] = useState<any>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !templateId) return;
    let isMounted = true;
    const fetchData = async () => {
      try {
        setIsDetailLoading(true);

        const fetchCompaniesPromise = (async () => {
          if (!isSuperAdmin) return [];
          const res = await api.get("/v1/school/companies", { params: { per_page: 10 } });
          return res.data?.data || [];
        })();

        const [companies, templateRes] = await Promise.all([
          fetchCompaniesPromise,
          api.get(`/v1/company/assessment-templates/${templateId}`)
        ]);

        if (!isMounted) return;

        setCompaniesList(companies);
        const detail = templateRes.data?.data || templateRes.data || null;
        setTemplateDetail(detail);

        if (detail) {
          setTemplateName(detail.name || "");
          const cid = detail.company_id || detail.company?.id;
          setSelectedCompanyId(cid ? String(cid) : userCompanyId);
          const rawItems = (detail.items && detail.items.length > 0) 
            ? detail.items 
            : (detail.company_assessment_template_items || detail.assessment_template_items || []);
          if (rawItems && rawItems.length > 0) {
            setItems(rawItems.map((i: any) => ({
              id: i.id,
              aspect: i.component_name || i.aspect || i.name || "",
              weight: Number(i.weight) || 0
            })));
          } else {
            setItems([{ aspect: "Kriteria Aspek Teknis", weight: 100 }]);
          }
        }
      } catch (err) {
console.error(err);
      } finally {
        if (isMounted) {
          setIsDetailLoading(false);
        }
      }
    };

    fetchData();
    return () => { isMounted = false; };
  }, [templateId, authLoading, isSuperAdmin, userCompanyId]);

  const handleAddItem = () => {
    setItems(prev => [...prev, { aspect: "", weight: 10 }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) {
      showToast("Peringatan", "Minimal harus ada 1 item kriteria penilaian.", "info");
      return;
    }
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: "aspect" | "weight", value: any) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  const totalWeight = items.reduce((acc, curr) => acc + (Number(curr.weight) || 0), 0);

  const isSavingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!templateName.trim()) {
      showToast("Validasi Gagal", "Nama template kriteria wajib diisi.", "info");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    const finalCompanyId = isSuperAdmin ? selectedCompanyId : userCompanyId;

    if (!finalCompanyId) {
      showToast("Validasi Gagal", "Silakan pilih Perusahaan Mitra pemilik template.", "info");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (items.some(i => !i.aspect.trim())) {
      showToast("Validasi Gagal", "Seluruh nama kriteria aspek wajib diisi.", "info");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (totalWeight !== 100) {
      showToast("Validasi Bobot", `Total bobot persentase harus tepat 100%. Total saat ini: ${totalWeight}%.`, "info");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    const payload = {
      name: templateName.trim(),
      company_id: Number(finalCompanyId),
      items: items.map(i => ({
        ...(i.id ? { id: i.id } : {}),
        component_name: i.aspect.trim(),
        weight: Number(i.weight)
      }))
    };

    try {
      await api.put(`/v1/company/assessment-templates/${templateId}`, payload);
      sessionStorage.setItem("alert_message_success", `Template penilaian '${templateName}' berhasil diperbarui.`);
      router.push("/dashboard/company/assessment-templates");
    } catch (err: any) {
                  isSavingRef.current = false;
      setIsSaving(false);
showToast("Gagal", err.response?.data?.message || "Terjadi kesalahan saat memperbarui template.", "error");
    }
  };

  if (isDetailLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={32} className="text-primary animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat data template industri...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full pb-12">
      {/* Subpage Header Component */}
      <SubpageHeader
        title="Sunting Template Penilaian Industri"
        subtitle="Perbarui nama template varian posisi dan rincian bobot kriteria aspek industri."
        backUrl="/dashboard/company/assessment-templates"
        icon={Building2}
      />

      {/* Main Form Card */}
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg border border-zinc-200 shadow-xs space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
              Nama Template / Varian Posisi <span className="text-red-500">*</span>
            </label>
            <Input
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="Contoh: Template Penilaian Posisi Web Developer"
              required
              className="bg-white"
            />
          </div>

          {isSuperAdmin && (
            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
                Perusahaan Mitra <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                required
                className="w-full rounded-md border text-zinc-800 border-zinc-300 bg-white px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-zinc-500 transition cursor-pointer"
              >
                <option value="">-- Pilih Perusahaan Mitra --</option>
                {companiesList.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Aspects Section */}
        <div className="pt-4 border-t border-zinc-100 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
            <span className="text-xs font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
              <Layers size={16} className="text-blue-600" />
              Kriteria Aspek Industri & Bobot (%)
            </span>
            <span className={`text-xs font-bold px-2.5 py-1 rounded border ${
              totalWeight === 100 ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-700 border-red-200"
            }`}>
              Total Bobot: {totalWeight}% {totalWeight === 100 ? "✓ OK" : "(Wajib 100%)"}
            </span>
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 bg-zinc-50/80 p-3 rounded-lg border border-zinc-200">
                <span className="text-xs font-bold text-zinc-400 w-6 text-center">{idx + 1}.</span>
                <div className="flex-1">
                  <Input
                    value={item.aspect}
                    onChange={(e) => handleItemChange(idx, "aspect", e.target.value)}
                    placeholder="Nama Aspek (contoh: Penguasaan Framework / Produktivitas)"
                    className="bg-white text-xs font-medium"
                    required
                  />
                </div>
                <div className="w-28 flex items-center gap-1.5">
                  <Input
                    type="number"
                    min="1"
                    max="100"
                    value={item.weight}
                    onChange={(e) => handleItemChange(idx, "weight", e.target.value)}
                    placeholder="25"
                    className="bg-white text-xs font-bold text-center"
                    required
                  />
                  <span className="text-xs font-bold text-zinc-500">%</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveItem(idx)}
                  className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded transition cursor-pointer"
                  title="Hapus Kriteria"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddItem}
            className="w-full border-dashed border-zinc-300 text-zinc-600 hover:border-zinc-400 flex items-center justify-center gap-1.5 cursor-pointer py-2.5"
          >
            <Plus size={14} />
            Tambah Item Kriteria Aspek Industri
          </Button>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end pt-5 border-t border-zinc-100 gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push("/dashboard/company/assessment-templates")}
            disabled={isSaving}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="solid"
            size="sm"
            disabled={isSaving}
            className="flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
          >
            <Save size={14} />
            {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </div>
      </form>

      {/* Alert Modal */}
            <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />

          </div>
  );
}
