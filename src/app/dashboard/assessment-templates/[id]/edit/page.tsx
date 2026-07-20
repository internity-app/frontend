"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useQueryClient } from "@tanstack/react-query";
import { useAssessmentTemplateDetailQuery } from "@/hooks/queries/useAssessmentQueries";
import { useAllMajorsQuery } from "@/hooks/queries/useClassQueries";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { 
  ClipboardCheck, 
  Save, 
  X, 
  Plus, 
  Trash2, 
  AlertTriangle,
  Sparkles,
  RefreshCw
} from "lucide-react";

interface ComponentItem {
  id?: number;
  component_name: string;
  weight: number;
  maximum_score: number;
  display_order: number;
}

export default function EditAssessmentTemplatePage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();

  const id = params?.id ? parseInt(params.id as string) : 0;

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Fields
  const [name, setName] = useState("");
  const [majorId, setMajorId] = useState("");
  const [items, setItems] = useState<ComponentItem[]>([]);

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {}
  });

  // Guard access
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("assessment-templates:update");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Template Penilaian > Edit Template");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Load majors
  const { data: allMajors = [] } = useAllMajorsQuery(!authLoading);

  // Kaprog Specific Major Mapping
  const isKaprog = hasRole("Kaprog/Kaprodi");
  const managedMajor = allMajors.find((m: any) => m.name === user?.profile?.major_name);

  useEffect(() => {
    if (isKaprog && managedMajor) {
      setMajorId(String(managedMajor.id));
    }
  }, [isKaprog, managedMajor]);

  // Fetch single template details
  const { data: templateDetail, isLoading: isDetailLoading, isError } = useAssessmentTemplateDetailQuery(id, !authLoading && !!id);

  // Populate data when query completes
  useEffect(() => {
    if (templateDetail) {
      setName(templateDetail.name || "");
      setMajorId(templateDetail.major?.id ? String(templateDetail.major.id) : "");
      
      const mappedItems = templateDetail.items?.map((item: any) => ({
        id: item.id,
        component_name: item.component_name || "",
        weight: Number(item.weight || 0),
        maximum_score: Number(item.maximum_score || 100),
        display_order: Number(item.display_order || 1)
      })) || [];
      
      // Sort mapped items by display order initially
      mappedItems.sort((a: any, b: any) => a.display_order - b.display_order);
      setItems(mappedItems);
    }
  }, [templateDetail]);

  // Calculate total weight
  const totalWeight = items.reduce((sum, item) => sum + (item.weight || 0), 0);

  const showAlert = (title: string, message: string, type: "error" | "warning" = "error") => {
    setAlertConfig({
      isOpen: true,
      title,
      message,
      type,
      onConfirm: closeAlert
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  // Add new component row
  const handleAddItem = () => {
    const nextOrder = items.length > 0 ? Math.max(...items.map(i => i.display_order)) + 1 : 1;
    setItems(prev => [
      ...prev,
      { component_name: "", weight: 10, maximum_score: 100, display_order: nextOrder }
    ]);
  };

  // Remove component row
  const handleRemoveItem = (index: number) => {
    setItems(prev => prev.filter((_, idx) => idx !== index));
  };

  // Change individual field
  const handleFieldChange = (index: number, field: keyof ComponentItem, value: any) => {
    setItems(prev => prev.map((item, idx) => {
      if (idx === index) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  // Preset Template Pre-fills
  const loadPreset = (presetType: "standard" | "cognitive" | "technical") => {
    if (presetType === "standard") {
      setItems([
        { component_name: "Disiplin & Kehadiran", weight: 15, maximum_score: 100, display_order: 1 },
        { component_name: "Etika & Sopan Santun", weight: 15, maximum_score: 100, display_order: 2 },
        { component_name: "Kerja Sama & Kerja Tim", weight: 15, maximum_score: 100, display_order: 3 },
        { component_name: "Inisiatif & Kreativitas", weight: 15, maximum_score: 100, display_order: 4 },
        { component_name: "Tanggung Jawab Tugas", weight: 15, maximum_score: 100, display_order: 5 },
        { component_name: "Keahlian Kompetensi Kejuruan", weight: 25, maximum_score: 100, display_order: 6 }
      ]);
    } else if (presetType === "cognitive") {
      setItems([
        { component_name: "Sikap Kerja (Soft Skills)", weight: 30, maximum_score: 100, display_order: 1 },
        { component_name: "Pemahaman Teori Kognitif", weight: 30, maximum_score: 100, display_order: 2 },
        { component_name: "Implementasi Praktek Lapangan", weight: 40, maximum_score: 100, display_order: 3 }
      ]);
    } else if (presetType === "technical") {
      setItems([
        { component_name: "Kedisiplinan & Etika Industri", weight: 20, maximum_score: 100, display_order: 1 },
        { component_name: "Penguasaan Alat & Prosedur K3", weight: 30, maximum_score: 100, display_order: 2 },
        { component_name: "Kualitas Hasil Pekerjaan Teknis", weight: 50, maximum_score: 100, display_order: 3 }
      ]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      showAlert("Validasi Gagal", "Nama template penilaian wajib diisi.");
      return;
    }

    if (!majorId) {
      showAlert("Validasi Gagal", "Program keahlian/jurusan wajib dipilih.");
      return;
    }

    if (items.length === 0) {
      showAlert("Validasi Gagal", "Wajib menambahkan minimal 1 komponen penilaian.");
      return;
    }

    // Validate that total weight is exactly 100
    if (totalWeight !== 100) {
      showAlert("Validasi Gagal", `Total bobot komponen saat ini adalah ${totalWeight}%. Aturan sistem menetapkan total bobot penilaian harus berjumlah tepat 100%.`);
      return;
    }

    // Check empty component names
    const hasEmptyName = items.some(i => !i.component_name.trim());
    if (hasEmptyName) {
      showAlert("Validasi Gagal", "Semua kolom Nama Komponen Penilaian wajib diisi.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        name: name.trim(),
        major_id: parseInt(majorId),
        items: items.map((item, idx) => ({
          component_name: item.component_name.trim(),
          weight: Number(item.weight),
          maximum_score: Number(item.maximum_score || 100),
          display_order: Number(item.display_order || idx + 1)
        }))
      };

      await api.put(`/v1/school/assessment-templates/${id}`, payload);

      sessionStorage.setItem("alert_message_success", "Template penilaian berhasil diperbarui!");
      queryClient.invalidateQueries({ queryKey: ["assessmentTemplates"] });
      queryClient.invalidateQueries({ queryKey: ["assessmentTemplateDetail", id] });
      
      router.push("/dashboard/assessment-templates");
    } catch (err: any) {
      console.error("Failed to update template:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat memperbarui template.");
      showAlert("Gagal Menyimpan", errorText);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isDetailLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  if (isError || !templateDetail) {
    return (
      <div className="p-8 text-center text-zinc-500">
        <p className="font-semibold text-lg">Gagal Memuat Detail Template</p>
        <p className="text-sm mt-1">Data tidak ditemukan atau Anda tidak memiliki akses.</p>
        <Button variant="solid" size="sm" onClick={() => router.push("/dashboard/assessment-templates")} className="mt-4">
          Kembali ke Template
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={closeAlert}
      />

      <SubpageHeader
        title={`Sunting Template: ${templateDetail.name}`}
        subtitle="Ubah rancangan penilaian dinamis beserta pembobotan nilai per program studi jurusan."
        backUrl="/dashboard/assessment-templates"
        icon={ClipboardCheck}
      />

      {/* Preset Loader */}
      <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5">
          <span className="text-sm font-bold text-zinc-900 flex items-center gap-1.5">
            <Sparkles size={16} className="text-zinc-500" />
            Gunakan Preset Cepat
          </span>
          <p className="text-xs text-zinc-500">
            Muat ulang contoh rancangan penilaian standar industri secara instan untuk mempercepat input data.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loadPreset("standard")}
            className="rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-bold text-zinc-700 px-3 py-1.5 transition cursor-pointer"
          >
            Sikap & Kinerja (6 Komponen)
          </button>
          <button
            type="button"
            onClick={() => loadPreset("cognitive")}
            className="rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-bold text-zinc-700 px-3 py-1.5 transition cursor-pointer"
          >
            Kognitif & Softskill (3 Komponen)
          </button>
          <button
            type="button"
            onClick={() => loadPreset("technical")}
            className="rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-bold text-zinc-700 px-3 py-1.5 transition cursor-pointer"
          >
            Prosedural & Praktik (3 Komponen)
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Bagian Induk Template */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 pb-6 border-b border-zinc-200">
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-zinc-950">Nama Template Penilaian <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="cth. Penilaian Aspek Teknis & Non-Teknis SMK"
                required
                className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-zinc-950">Program Keahlian / Jurusan <span className="text-red-500">*</span></label>
              <select
                value={majorId}
                onChange={(e) => setMajorId(e.target.value)}
                required
                disabled={isKaprog && !!managedMajor}
                className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold disabled:bg-zinc-50 disabled:text-zinc-400"
              >
                {isKaprog && managedMajor ? (
                  <option value={managedMajor.id}>
                    [{managedMajor.code}] {managedMajor.name}
                  </option>
                ) : (
                  <>
                    <option value="">Pilih Jurusan</option>
                    {allMajors.map((m: any) => (
                      <option key={m.id} value={m.id}>
                        [{m.code}] {m.name}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Bagian Komponen Penilaian Dinamis */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <h3 className="text-base font-bold text-zinc-900">Komponen Penilaian</h3>
                <p className="text-xs text-zinc-500">Tentukan nama indikator, bobot penilaian (%), dan skor maksimumnya.</p>
              </div>
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1 text-xs font-bold text-zinc-700 bg-zinc-50 border border-zinc-200 rounded px-2.5 py-1.5 hover:bg-zinc-100 hover:text-zinc-950 transition cursor-pointer"
              >
                <Plus size={14} />
                Tambah Indikator
              </button>
            </div>

            {/* List Row Dinamis */}
            <div className="space-y-3">
              {items.map((item, index) => (
                <div 
                  key={index} 
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3 bg-zinc-50 rounded-lg border border-zinc-200 items-center"
                >
                  {/* Tampilan Urutan */}
                  <div className="sm:col-span-1 flex items-center justify-center font-mono font-bold text-zinc-400 text-xs sm:text-sm">
                    #{index + 1}
                  </div>

                  {/* Nama Komponen */}
                  <div className="sm:col-span-4 space-y-1">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block sm:hidden">Nama Indikator</span>
                    <input
                      type="text"
                      value={item.component_name}
                      onChange={(e) => handleFieldChange(index, "component_name", e.target.value)}
                      placeholder="cth. Kedisiplinan & Sikap"
                      required
                      className="w-full rounded border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
                    />
                  </div>

                  {/* Bobot Nilai (%) */}
                  <div className="sm:col-span-2 space-y-1">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block sm:hidden">Bobot (%)</span>
                    <div className="relative">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={item.weight}
                        onChange={(e) => handleFieldChange(index, "weight", Math.max(0, parseFloat(e.target.value) || 0))}
                        required
                        className="w-full rounded border border-zinc-200 bg-white pl-3 pr-6 py-1.5 text-sm text-zinc-900 font-bold outline-none focus:border-zinc-500 transition text-center font-mono"
                      />
                      <span className="absolute right-2.5 top-2 text-xs font-bold text-zinc-400">%</span>
                    </div>
                  </div>

                  {/* Nilai Maksimum */}
                  <div className="sm:col-span-2 space-y-1">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block sm:hidden">Nilai Maks</span>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={item.maximum_score}
                      onChange={(e) => handleFieldChange(index, "maximum_score", Math.max(0, parseInt(e.target.value) || 100))}
                      required
                      className="w-full rounded border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-900 font-bold outline-none focus:border-zinc-500 transition text-center font-mono"
                    />
                  </div>

                  {/* Urutan Tampilan */}
                  <div className="sm:col-span-2 space-y-1">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block sm:hidden">Urutan</span>
                    <input
                      type="number"
                      min={1}
                      value={item.display_order}
                      onChange={(e) => handleFieldChange(index, "display_order", Math.max(1, parseInt(e.target.value) || 1))}
                      required
                      className="w-full rounded border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition text-center font-mono"
                    />
                  </div>

                  {/* Tombol Hapus */}
                  <div className="sm:col-span-1 flex justify-center sm:justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(index)}
                      className="p-2 text-red-500 hover:bg-red-50 hover:text-red-700 rounded transition cursor-pointer"
                      title="Hapus Indikator"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                </div>
              ))}
            </div>

            {/* Status Total Bobot & Aturan Bisnis */}
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 rounded-lg border gap-3 bg-zinc-50 border-zinc-200">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className={`shrink-0 ${totalWeight === 100 ? "text-emerald-500" : "text-amber-500"}`} />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-zinc-900 block">Total Bobot Komponen Penilaian</span>
                  <p className="text-[11px] text-zinc-500">Jumlah seluruh bobot dalam satu template wajib tepat bernilai 100%.</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-base font-extrabold font-mono px-3 py-1 rounded border ${
                  totalWeight === 100 
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700" 
                    : "bg-red-50 border-red-200 text-red-700"
                }`}>
                  {totalWeight}%
                </span>
                {totalWeight === 100 ? (
                  <span className="text-xs font-bold text-emerald-700">Valid</span>
                ) : (
                  <span className="text-xs font-bold text-red-600">Tidak Valid</span>
                )}
              </div>
            </div>

          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-zinc-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push("/dashboard/assessment-templates")}
              disabled={isSubmitting}
              className="flex items-center gap-1.5"
            >
              <X size={14} />
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              size="sm"
              disabled={isSubmitting || totalWeight !== 100}
              className="flex items-center gap-1.5 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save size={14} />
              {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>

        </form>
      </div>

    </div>
  );
}
