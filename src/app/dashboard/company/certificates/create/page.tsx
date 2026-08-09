"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyCertificateSchema, CompanyCertificateInput } from "@/schemas";
import { placementService } from "@/services";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AsyncSelect from "@/components/ui/AsyncSelect";
import PermissionGate from "@/components/auth/PermissionGate";

import { Award, Plus, Upload } from "lucide-react";
import { InternshipPlacement } from "@/types";
import { toast } from "@/lib/toast";

import { useCreateCompanyCertificateMutation } from "@/hooks/mutations/useCompanyCertificateMutations";

export default function CreateCompanyCertificatePage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Unggah Sertifikat Industri");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canCreate = hasPermission("industry-certificates:create");

  const [placementId, setPlacementId] = useState("");
  const [placementLabel, setPlacementLabel] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CompanyCertificateInput>({
    resolver: zodResolver(companyCertificateSchema),
    defaultValues: {
      internship_placement_id: "",
      certificate_number: "",
      issue_date: "",
    },
  });

  const createCertificateMutation = useCreateCompanyCertificateMutation();

  // Fetch Placements Options (Siswa Magang Aktif)
  const fetchPlacementOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await placementService.getPlacements({ status: "Active", search: query, per_page });
    const list = res.data?.data || [];
    return list.map((p: InternshipPlacement) => ({
      value: String(p.id),
      label: `${p.student?.full_name ?? "Siswa"} (NIS: ${p.student?.student_number ?? "-"}) — ${p.company?.name ?? "Perusahaan"}`,
    }));
  }, []);

  // Handle Form Submission
  const onSubmit = async (data: CompanyCertificateInput) => {
    if (!selectedFile) {
      toast.error("Pilih berkas sertifikat (PDF / Gambar) terlebih dahulu.");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("internship_placement_id", data.internship_placement_id || placementId);
      if (data.certificate_number) formData.append("certificate_number", data.certificate_number);
      if (data.issue_date) formData.append("issue_date", data.issue_date);
      // FIXED: Use "certificate_file" to match backend expectation instead of "file"
      formData.append("certificate_file", selectedFile);

      await createCertificateMutation.mutateAsync(formData);
      router.push("/dashboard/company/certificates");
    } catch (err: unknown) {
      console.error(err);
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/certificates">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Unggah Sertifikat Kelulusan Industri"
          subtitle="Pilih siswa magang aktif dan unggah berkas sertifikat kelulusan yang telah diterbitkan perusahaan Anda."
          backUrl="/dashboard/company/certificates"
          icon={Award}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <AsyncSelect
                label="Pilih Siswa Magang *"
                placeholder="Ketik nama siswa atau NIS..."
                value={placementId}
                initialLabel={placementLabel}
                onChange={(val, opt) => {
                  setPlacementId(val);
                  setPlacementLabel(opt?.label || "");
                  setValue("internship_placement_id", val || "", { shouldValidate: true });
                }}
                fetchOptions={fetchPlacementOptions}
                error={errors.internship_placement_id?.message}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Nomor Sertifikat (Opsional)"
                  placeholder="Contoh: CERT/IND/2026/001"
                  {...register("certificate_number")}
                />

                <Input
                  type="date"
                  label="Tanggal Terbit (Opsional)"
                  {...register("issue_date")}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-navy">
                  Unggah Berkas Sertifikat (Hanya PDF) *
                </label>
                <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-text-muted transition-colors">
                  <Upload size={32} className="mx-auto text-text-muted mb-2" />
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    className="hidden"
                    id="company-cert-file-input"
                  />
                  <label
                    htmlFor="company-cert-file-input"
                    className="cursor-pointer text-sm font-semibold text-blue hover:text-blue/80"
                  >
                    {selectedFile ? selectedFile.name : "Klik untuk memilih berkas PDF"}
                  </label>
                  <p className="text-xs text-text-muted mt-1">Format yang didukung: PDF (Maks. 5MB)</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/company/certificates")} disabled={createCertificateMutation.isPending}>
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                disabled={!placementId || !selectedFile || createCertificateMutation.isPending}
                isLoading={createCertificateMutation.isPending}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Plus size={16} /> Unggah Sertifikat
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
