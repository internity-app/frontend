"use client";

import React, { useRef, useEffect, useState, use } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";

import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { toast } from "@/lib/toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { academicService, assessmentService } from "@/services";
import { Major, AssessmentTemplate } from "@/types";

import { 
  Save, 
  Plus, 
  Trash2, 
  BookOpen, 
  Layers,
  RefreshCw
} from "lucide-react";

export default function EditSchoolAssessmentTemplatePage() {
  const params = useParams();
  const templateId = Number(params?.id);

  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Form States
  const [templateName, setTemplateName] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [items, setItems] = useState<Array<{ id?: number; aspect: string; weight: number }>>([]);
  
  const canRead = hasRole("Super Admin") || hasPermission("school-assessment-templates:read");
  const canUpdate = hasRole("Super Admin") || hasPermission("school-assessment-templates:update");

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Template Penilaian Sidang > Sunting Template");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [majorsList, setMajorsList] = useState<Major[]>([]);
  const [templateDetail, setTemplateDetail] = useState<AssessmentTemplate | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !templateId) return;
    let isMounted = true;
    const fetchTemplateAndMajors = async () => {
      try {
        setIsDetailLoading(true);
        const [majorsRes, templateRes] = await Promise.all([
          academicService.getMajors({ per_page: 20 }),
          assessmentService.getSchoolTemplates({ id: templateId })
        ]);

        if (!isMounted) return;

        setMajorsList(majorsRes.data?.data || []);
        let rawDetail = (templateRes.data?.data || [])[0] || templateRes.data || null;
        setTemplateDetail(rawDetail as AssessmentTemplate | null);

        if (rawDetail) {
          setTemplateName(rawDetail.name ?? "");
          const majorIdVal = rawDetail.major?.id || rawDetail.major_id;
          setSelectedMajorId(majorIdVal ? String(majorIdVal) : "");
          if (rawDetail.items && rawDetail.items.length > 0) {
            setItems(((rawDetail.items as unknown) as Record<string, unknown>[]).map((i) => ({
              id: i.id as number | undefined,
              aspect: (i.aspect as string) ?? (i.component_name as string) ?? (i.name as string) ?? "",
              weight: Number(i.weight) || 0
            })));
          } else {
            setItems([{ aspect: "Kriteria Penilaian", weight: 100 }]);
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

    fetchTemplateAndMajors();
    return () => { isMounted = false; };
  }, [templateId, authLoading]);

  const handleAddItem = () => {
    setItems(prev => [...prev, { aspect: "", weight: 10 }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) {
      toast.info("Minimal harus ada 1 item kriteria penilaian.");
      return;
    }
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: "aspect" | "weight", value: unknown) => {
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
      toast.info("Nama template wajib diisi.");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (!selectedMajorId) {
      toast.info("Silakan pilih Program Keahlian (Jurusan) pemilik template.");
      return;
    }

    if (items.some(i => !i.aspect.trim())) {
      toast.info("Seluruh nama kriteria aspek wajib diisi.");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (totalWeight !== 100) {
      toast.info(`Total bobot persentase harus tepat 100%. Total saat ini: ${totalWeight}%.`);
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    const payload = {
      name: templateName.trim(),
      major_id: Number(selectedMajorId),
      items: items.map(i => ({
        ...(i.id ? { id: i.id } : {}),
        component_name: i.aspect.trim(),
        weight: Number(i.weight)
      }))
    };

    try {
      await assessmentService.updateSchoolTemplate(templateId, payload);
      sessionStorage.setItem("alert_message_success", `Template penilaian '${templateName}' berhasil diperbarui.`);
      router.push("/dashboard/school-assessment-templates");
    } catch (err: unknown) {
      isSavingRef.current = false;
      setIsSaving(false);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || "Terjadi kesalahan saat memperbarui template.");
    }
  };

  if (isDetailLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={32} className="text-primary animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat data template sidang...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school-assessment-templates">
    <div className="space-y-6 w-full pb-12">
      {/* Subpage Header Component */}
      <SubpageHeader
        title="Sunting Template Penilaian Sidang"
        subtitle="Perbarui nama template, jurusan pengampu, dan rincian bobot kriteria aspek."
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
                      .filter((m: Major) => m.id.toString() === selectedMajorId)
                      .map((m: Major) => ({ value: m.id.toString(), label: `${m.name} (${m.code})` }))
                  : [
                      { value: "", label: "-- Umum / Semua Jurusan --" },
                      ...majorsList.map((m: Major) => ({ value: m.id.toString(), label: `${m.name} (${m.code})` }))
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
            {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </div>
      </form>



          </div>
    </PermissionGate>
  );
}
