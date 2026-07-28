"use client";

import React, { useRef, useEffect, useState, use, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";

import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { toast } from "@/lib/toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { companyService, assessmentService } from "@/services";

import { 
  Save, 
  Plus, 
  Trash2, 
  Building2, 
  Layers,
  RefreshCw
} from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { Company, AssessmentTemplate } from "@/types";

export default function EditCompanyAssessmentTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const templateId = Number(resolvedParams.id);

  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const isSuperAdmin = hasRole("Super Admin");

  // Form States
  const [templateName, setTemplateName] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [selectedCompanyLabel, setSelectedCompanyLabel] = useState("");
  const [items, setItems] = useState<Array<{ id?: number; aspect: string; weight: number }>>([]);

  // Alert State
  

  const canRead = hasRole("Super Admin") || hasPermission("company-assessment-templates:read");
  const canCreate = hasRole("Super Admin") || hasPermission("company-assessment-templates:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("company-assessment-templates:update");
  const canDelete = hasRole("Super Admin") || hasPermission("company-assessment-templates:delete");

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Template Penilaian Industri > Sunting Template");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [templateDetail, setTemplateDetail] = useState<AssessmentTemplate | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(true);

  const fetchCompanyOptions = useCallback(async (query: string) => {
    const res = await companyService.getCompanies({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({ value: String(c.id), label: c.name }));
  }, []);

  useEffect(() => {
    if (authLoading || !templateId) return;
    let isMounted = true;
    const fetchData = async () => {
      try {
        setIsDetailLoading(true);

        const templateRes = await assessmentService.getCompanyTemplateById(templateId);

        if (!isMounted) return;

        const detail = templateRes.data?.data || templateRes.data || null;
        setTemplateDetail(detail);

        if (detail) {
          setTemplateName(detail.name ?? "");
          const detailRec = (detail as unknown) as Record<string, unknown>;
          const cid = detail.company_id || (detailRec.company as Record<string, unknown>)?.id;
          setSelectedCompanyId(cid ? String(cid) : "");
          setSelectedCompanyLabel((detailRec.company as Record<string, unknown>)?.name as string || "");
          const rawItems = (detail.items && detail.items.length > 0) 
            ? detail.items 
            : (detailRec.company_assessment_template_items || detailRec.assessment_template_items || []);
          if (Array.isArray(rawItems) && rawItems.length > 0) {
            setItems((rawItems as Record<string, unknown>[]).map((i) => ({
              id: i.id as number | undefined,
              aspect: (i.component_name as string) ?? (i.aspect as string) ?? (i.name as string) ?? "",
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
    fetchData();
    return () => { isMounted = false; };
  }, [templateId, authLoading]);

  const handleAddAspect = () => {
    setItems((prev) => [...prev, { aspect: "", weight: 0 }]);
  };

  const handleRemoveAspect = (index: number) => {
    if (items.length <= 1) {
      toast.error("Template harus memiliki minimal 1 kriteria aspek.");
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: "aspect" | "weight", value: string | number) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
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
      toast.error("Nama template posisi tidak boleh kosong.");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (!selectedCompanyId) {
      toast.error("Perusahaan mitra wajib dipilih.");
      toast.error("Wajib menambahkan minimal 1 kriteria aspek penilaian.");
      return;
    }

    const invalidItem = items.find((i) => !i.aspect.trim() || Number(i.weight) <= 0);
    if (invalidItem) {
      toast.error("Setiap kriteria wajib memiliki nama aspek dan bobot nilai > 0.");
      return;
    }

    const totalWeight = items.reduce((sum, i) => sum + Number(i.weight), 0);
    if (totalWeight !== 100) {
      toast.error(`Total akumulasi bobot kriteria harus persis 100%. Saat ini: ${totalWeight}%.`);
      return;
    }

    isSavingRef.current = true;
    setIsSaving(true);

    const payload = {
      name: templateName.trim(),
      company_id: Number(selectedCompanyId),
      items: items.map(i => ({
        ...(i.id ? { id: i.id } : {}),
        component_name: i.aspect.trim(),
        weight: Number(i.weight)
      }))
    };

    try {
      await assessmentService.updateCompanyTemplate(templateId, payload as Parameters<typeof assessmentService.updateCompanyTemplate>[1]);
      sessionStorage.setItem("alert_message_success", `Template penilaian '${templateName}' berhasil diperbarui.`);
      router.push("/dashboard/company/assessment-templates");
    } catch (err: unknown) {
      isSavingRef.current = false;
      setIsSaving(false);
      const axiosError = err as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || "Terjadi kesalahan saat memperbarui template.");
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
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/assessment-templates">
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
          <Input
            label="Nama Template / Varian Posisi"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            placeholder="Contoh: Template Penilaian Posisi Web Developer"
            required
            className="bg-white"
          />

          <AsyncSelect
            label="Perusahaan Mitra *"
            placeholder="Ketik nama perusahaan mitra..."
            value={selectedCompanyId}
            initialLabel={selectedCompanyLabel}
            onChange={(val, opt) => {
              setSelectedCompanyId(val);
              setSelectedCompanyLabel(opt?.label || "");
            }}
            fetchOptions={fetchCompanyOptions}
          />
        </div>

        {/* Aspects Section */}
        <div className="pt-4 border-t border-zinc-100 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
            <span className="text-xs font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
              <Layers size={16} className="text-blue-600" />
              Kriteria Aspek Industri & Bobot (%)
            </span>
            <Badge variant={totalWeight === 100 ? "success" : "danger"}>
              Total Bobot: {totalWeight}% {totalWeight === 100 ? "✓ OK" : "(Wajib 100%)"}
            </Badge>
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
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleRemoveAspect(idx)}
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
            onClick={handleAddAspect}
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


          </div>
    </PermissionGate>
  );
}
