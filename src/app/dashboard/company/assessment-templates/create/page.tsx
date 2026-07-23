"use client";

import React, { useRef, useEffect, useState } from "react";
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
  Sliders,
  RefreshCw
} from "lucide-react";

export default function CreateCompanyAssessmentTemplatePage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const isSuperAdmin = hasRole("Super Admin");
  const userCompanyId = user?.profile?.company_id ? String(user.profile.company_id) : (user?.company_id ? String(user.company_id) : "");

  // Form States
  const [templateName, setTemplateName] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");

  // Sync selectedCompanyId when userCompanyId changes (for company users)
  useEffect(() => {
    if (userCompanyId && !selectedCompanyId) {
      setSelectedCompanyId(userCompanyId);
    }
  }, [userCompanyId, selectedCompanyId]);

  const [items, setItems] = useState<Array<{ aspect: string; weight: number }>>([
    { aspect: "Kedisiplinan & Kehadiran Industri", weight: 25 },
    { aspect: "Keahlian Teknis & Produktivitas Kerja", weight: 50 },
    { aspect: "Etika, Sikap & Kerjasama Tim", weight: 25 }
  ]);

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
    if (!authLoading && !canCreate) {
      router.push("/dashboard/company/assessment-templates");
    }
  }, [authLoading, canCreate, router]);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Template Penilaian Industri > Tambah Template");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch companies if Super Admin
  const [companiesList, setCompaniesList] = useState<any[]>([]);
  const [isCompaniesLoading, setIsCompaniesLoading] = useState(false);

  useEffect(() => {
    if (authLoading || !isSuperAdmin) return;
    let isMounted = true;
    const fetchCompanies = async () => {
      try {
        setIsCompaniesLoading(true);
        const res = await api.get("/v1/school/companies", { params: { per_page: 10 } });
        if (isMounted) {
          setCompaniesList(res.data?.data || []);
        }
      } catch (err) {
console.error(err);
      } finally {
        if (isMounted) {
          setIsCompaniesLoading(false);
        }
      }
    };
    fetchCompanies();
    return () => { isMounted = false; };
  }, [authLoading, isSuperAdmin]);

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
        component_name: i.aspect.trim(),
        weight: Number(i.weight)
      }))
    };

    try {
      await api.post("/v1/company/assessment-templates", payload);
      sessionStorage.setItem("alert_message_success", `Template penilaian '${templateName}' berhasil dibuat.`);
      router.push("/dashboard/company/assessment-templates");
    } catch (err: any) {
                  isSavingRef.current = false;
      setIsSaving(false);
showToast("Gagal", err.response?.data?.message || "Terjadi kesalahan saat membuat template.", "error");
    }
  };

  return (
    <div className="space-y-6 w-full pb-12">
      {/* Subpage Header Component */}
      <SubpageHeader
        title="Tambah Template Penilaian Industri"
        subtitle="Buat varian standar kriteria penilaian aspek teknis perusahaan per posisi/divisi magang."
        backUrl="/dashboard/company/assessment-templates"
        icon={Building2}
      />

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Form Meta Information */}
        <div className="bg-white border border-zinc-200 rounded-lg p-5 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-zinc-950 border-b border-zinc-100 pb-3 flex items-center gap-2">
            <Building2 size={18} className="text-zinc-500" />
            Informasi Dasar Template
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {isSuperAdmin ? (
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700 uppercase tracking-wider block">
                  Perusahaan Mitra Pembina <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedCompanyId}
                  onChange={(e) => setSelectedCompanyId(e.target.value)}
                  className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 font-semibold"
                  required
                >
                  <option value="">-- Pilih Perusahaan Mitra --</option>
                  {companiesList.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700 uppercase tracking-wider block">
                  Perusahaan Mitra Pembina
                </label>
                <input
                  type="text"
                  readOnly
                  value={(user?.profile as any)?.company?.name || (user?.profile as any)?.company_name || "Perusahaan Saya"}
                  className="w-full rounded-md border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-600 font-bold cursor-not-allowed outline-none"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-700 uppercase tracking-wider block">
                Nama Varian Template <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="Contoh: Kriteria Penilaian Divisi Web Development"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                required
              />
            </div>
          </div>
        </div>

        {/* Dynamic Items Builder Card */}
        <div className="bg-white border border-zinc-200 rounded-lg p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-zinc-100 pb-3 gap-2">
            <h2 className="text-base font-bold text-zinc-950 flex items-center gap-2">
              <Sliders size={18} className="text-zinc-500" />
              Rincian Aspek & Bobot Penilaian (Wajib 100%)
            </h2>

            <div className={`px-3 py-1 rounded-full text-xs font-bold font-mono border ${
              totalWeight === 100
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-red-50 text-red-700 border-red-200"
            }`}>
              Total Bobot: {totalWeight}% / 100%
            </div>
          </div>

          <div className="space-y-3">
            {items.map((item, index) => (
              <div 
                key={index}
                className="flex items-center gap-3 p-3 rounded-lg border border-zinc-200 bg-zinc-50/50 hover:bg-zinc-50 transition"
              >
                <span className="h-7 w-7 rounded-full bg-zinc-200 text-zinc-700 text-xs font-bold flex items-center justify-center font-mono shrink-0">
                  {index + 1}
                </span>

                <div className="flex-1 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                  <div className="sm:col-span-3">
                    <Input
                      placeholder="Nama Aspek Kriteria (Contoh: Penguasaan Framework React / Kedisiplinan Kode)"
                      value={item.aspect}
                      onChange={(e) => handleItemChange(index, "aspect", e.target.value)}
                      required
                    />
                  </div>

                  <div className="relative">
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      placeholder="Bobot %"
                      value={item.weight}
                      onChange={(e) => handleItemChange(index, "weight", Number(e.target.value))}
                      required
                    />
                    <span className="absolute right-3 top-2.5 text-xs font-bold text-zinc-400">
                      %
                    </span>
                  </div>
                </div>

                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(index)}
                    className="p-2 text-zinc-400 hover:text-red-600 rounded-md hover:bg-red-50 transition cursor-pointer"
                    title="Hapus Kriteria Ini"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddItem}
            className="w-full sm:w-auto flex items-center justify-center gap-1.5 cursor-pointer text-xs"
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
            {isSaving ? "Menyimpan..." : "Simpan Template Industri"}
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
