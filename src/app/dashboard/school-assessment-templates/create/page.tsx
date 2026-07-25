"use client";

import React, { useRef, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";

import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { api } from "@/lib/api";

import { 
  Save, 
  Plus, 
  Trash2, 
  BookOpen, 
  Layers,
  RefreshCw
} from "lucide-react";

export default function CreateSchoolAssessmentTemplatePage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Form States
  const [templateName, setTemplateName] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [items, setItems] = useState<Array<{ aspect: string; weight: number }>>([
    { aspect: "Kualitas Laporan & Dokumentasi", weight: 30 },
    { aspect: "Presentasi & Penguasaan Materi", weight: 40 },
    { aspect: "Tanya Jawab & Respon Ujian", weight: 30 }
  ]);

  // Alert State
  
  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "error" as "success" | "info" | "error" });

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "error") => {
    setToast({ open: true, title, msg, type });
  };

  
  
  const canRead = hasRole("Super Admin") || hasPermission("school-assessment-templates:read");
  const canCreate = hasRole("Super Admin") || hasPermission("school-assessment-templates:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("school-assessment-templates:update");
  const canDelete = hasRole("Super Admin") || hasPermission("school-assessment-templates:delete");

  // Check Write Access
  useEffect(() => {
    if (!authLoading && !canCreate) {
      router.push("/dashboard/school-assessment-templates");
    }
  }, [authLoading, canCreate, router]);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Template Penilaian Sidang > Tambah Template");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [majorsList, setMajorsList] = useState<any[]>([]);
  const [isMajorsLoading, setIsMajorsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchMajors = async () => {
      try {
        setIsMajorsLoading(true);
        const res = await api.get("/v1/school/majors", { params: { per_page: 10 } });
        if (isMounted) {
          const list = res.data?.data?.data || res.data?.data || [];
          setMajorsList(list);

          // If the user is Kaprog, lock the major
          if (hasRole("Kaprog/Kaprodi")) {
            const userMajorName = (user?.profile as any)?.major_name;
            const kaprogMajor = list.find(
              (m: any) => m.name.toLowerCase() === userMajorName?.toLowerCase()
            );
            if (kaprogMajor) {
              setSelectedMajorId(kaprogMajor.id.toString());
            }
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) {
          setIsMajorsLoading(false);
        }
      }
    };
    fetchMajors();
    return () => { isMounted = false; };
  }, [authLoading, user, hasRole]);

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
      showToast("Validasi Gagal", "Nama template wajib diisi.", "info");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (!selectedMajorId) {
      showToast("Validasi Gagal", "Silakan pilih Program Keahlian (Jurusan) pemilik template.", "info");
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
      major_id: Number(selectedMajorId),
      items: items.map(i => ({
        component_name: i.aspect.trim(),
        weight: Number(i.weight)
      }))
    };

    try {
      await api.post("/v1/school/assessment-templates", payload);
      sessionStorage.setItem("alert_message_success", `Template penilaian '${templateName}' berhasil dibuat.`);
      router.push("/dashboard/school-assessment-templates");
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
        title="Tambah Template Penilaian Sidang"
        subtitle="Buat master format aspek penilaian sidang sekolah untuk jurusan tertentu atau umum."
        backUrl="/dashboard/school-assessment-templates"
        icon={BookOpen}
      />

      {/* Main Form Card */}
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg border border-zinc-200 shadow-xs space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Input
            label="Nama Template"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            placeholder="Contoh: Format Nilai Sidang SIJA"
            required
            className="bg-white"
          />

          <div>
            <Select
              label="Program Keahlian (Jurusan)"
              value={selectedMajorId}
              onChange={(e) => setSelectedMajorId(e.target.value)}
              disabled={hasRole("Kaprog/Kaprodi")}
              options={
                hasRole("Kaprog/Kaprodi") && selectedMajorId
                  ? majorsList
                      .filter((m: any) => m.id.toString() === selectedMajorId)
                      .map((m: any) => ({ value: m.id.toString(), label: `${m.name} (${m.code})` }))
                  : [
                      { value: "", label: "-- Umum / Semua Jurusan --" },
                      ...majorsList.map((m: any) => ({ value: m.id.toString(), label: `${m.name} (${m.code})` }))
                    ]
              }
            />
          </div>
        </div>

        {/* Aspects Section */}
        <div className="pt-4 border-t border-zinc-100 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
            <span className="text-xs font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
              <Layers size={16} className="text-blue-600" />
              Kriteria Aspek Penilaian & Bobot (%)
            </span>
            {totalWeight === 100 ? (
              <Badge variant="success">Total Bobot: 100% ✓ OK</Badge>
            ) : (
              <Badge variant="danger">Total Bobot: {totalWeight}% (Wajib 100%)</Badge>
            )}
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 bg-zinc-50/80 p-3 rounded-lg border border-zinc-200">
                <span className="text-xs font-bold text-zinc-400 w-6 text-center">{idx + 1}.</span>
                <div className="flex-1">
                  <Input
                    value={item.aspect}
                    onChange={(e) => handleItemChange(idx, "aspect", e.target.value)}
                    placeholder="Nama Aspek (contoh: Kualitas Laporan & Dokumen)"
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
                    placeholder="30"
                    className="bg-white text-xs font-bold text-center"
                    required
                  />
                  <span className="text-xs font-bold text-zinc-500">%</span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveItem(idx)}
                  title="Hapus Kriteria"
                >
                  <Trash2 size={16} />
                </Button>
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
            Tambah Item Kriteria Aspek
          </Button>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end pt-5 border-t border-zinc-100 gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push("/dashboard/school-assessment-templates")}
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
            {isSaving ? "Menyimpan..." : "Simpan Template Sidang"}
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
