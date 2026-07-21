"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useCreateCompanyAssessmentTemplateMutation } from "@/hooks/mutations/useCompanyAssessmentMutations";
import { useAllCompaniesQuery } from "@/hooks/queries/usePlacementQueries";

import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SubpageHeader from "@/components/ui/SubpageHeader";

import { 
  Save, 
  Plus, 
  Trash2, 
  Building2, 
  Layers 
} from "lucide-react";

export default function CreateCompanyAssessmentTemplatePage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const isSuperAdmin = hasRole("Super Admin");
  const userCompanyId = user?.company_id ? String(user.company_id) : "";

  // Form States
  const [templateName, setTemplateName] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState(userCompanyId);
  const [items, setItems] = useState<Array<{ aspect: string; weight: number }>>([
    { aspect: "Kedisiplinan & Kehadiran Industri", weight: 25 },
    { aspect: "Keahlian Teknis & Produktivitas Kerja", weight: 50 },
    { aspect: "Etika, Sikap & Kerjasama Tim", weight: 25 }
  ]);

  // Alert State
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: "success" | "error" | "warning" | "info";
  }>({
    isOpen: false,
    title: "",
    message: "",
    type: "info"
  });

  const showAlert = (title: string, message: string, type: "success" | "error" | "warning" | "info" = "info") => {
    setAlertConfig({ isOpen: true, title, message, type });
  };

  const closeAlert = () => {
    setAlertConfig(prev => ({ ...prev, isOpen: false }));
  };

  // Check Write Access
  useEffect(() => {
    if (!authLoading) {
      const allowed = isSuperAdmin || hasRole("Admin Perusahaan") || hasRole("Admin Pembimbing Perusahaan") || hasPermission("company-assessment-templates:create");
      if (!allowed) {
        router.push("/dashboard/company/assessment-templates");
      }
    }
  }, [authLoading, hasPermission, hasRole, isSuperAdmin, router]);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Template Penilaian Industri > Tambah Template");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch companies if Super Admin
  const { data: companiesList = [] } = useAllCompaniesQuery(!authLoading && isSuperAdmin);

  const createMutation = useCreateCompanyAssessmentTemplateMutation();

  const handleAddItem = () => {
    setItems(prev => [...prev, { aspect: "", weight: 10 }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) {
      showAlert("Peringatan", "Minimal harus ada 1 item kriteria penilaian.", "warning");
      return;
    }
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: "aspect" | "weight", value: any) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  const totalWeight = items.reduce((acc, curr) => acc + (Number(curr.weight) || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!templateName.trim()) {
      showAlert("Validasi Gagal", "Nama template kriteria wajib diisi.", "warning");
      return;
    }

    const finalCompanyId = isSuperAdmin ? selectedCompanyId : userCompanyId;

    if (isSuperAdmin && !finalCompanyId) {
      showAlert("Validasi Gagal", "Silakan pilih Perusahaan Mitra pemilik template.", "warning");
      return;
    }

    if (items.some(i => !i.aspect.trim())) {
      showAlert("Validasi Gagal", "Seluruh nama kriteria aspek wajib diisi.", "warning");
      return;
    }

    if (totalWeight !== 100) {
      showAlert("Validasi Bobot", `Total bobot persentase harus tepat 100%. Total saat ini: ${totalWeight}%.`, "warning");
      return;
    }

    const payload = {
      name: templateName.trim(),
      company_id: finalCompanyId ? Number(finalCompanyId) : null,
      items: items.map(i => ({
        aspect: i.aspect.trim(),
        weight: Number(i.weight)
      }))
    };

    try {
      await createMutation.mutateAsync(payload);
      router.push("/dashboard/company/assessment-templates");
    } catch (err: any) {
      showAlert("Gagal", err.response?.data?.message || "Terjadi kesalahan saat membuat template.", "error");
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
            disabled={createMutation.isPending}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="solid"
            size="sm"
            disabled={createMutation.isPending}
            className="flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
          >
            <Save size={14} />
            {createMutation.isPending ? "Menyimpan..." : "Simpan Template Industri"}
          </Button>
        </div>
      </form>

      {/* Alert Modal */}
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
      />
    </div>
  );
}
