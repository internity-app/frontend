"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyCertificateSchema, CompanyCertificateInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";

import AsyncSelect from "@/components/ui/AsyncSelect";
import PermissionGate from "@/components/auth/PermissionGate";

import { Save, Award,  Upload } from "lucide-react";

import { useCreateCompanyCertificateMutation } from "@/hooks/mutations/company/certificatesMutations";
import { useCompanyAllocationOptionsFetcher, useCompanyOptionsFetcher } from "@/hooks/queries/global/selectOptionsQueries";

export default function CreateCompanyCertificatePage() {
  const router = useRouter();
  const { hasPermission, hasRoleType } = useAuthStore();



  const canCreate = hasPermission("industry-certificates:create");
  const isSchoolManagement = hasRoleType("school") || hasRoleType("super_admin");

  const [companyId, setCompanyId] = useState("");
  const [companyLabel, setCompanyLabel] = useState("");
  const [placementId, setPlacementId] = useState("");
  const [placementLabel, setPlacementLabel] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const {
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CompanyCertificateInput>({
    resolver: zodResolver(companyCertificateSchema),
    defaultValues: {
      internship_placement_id: "",
    },
  });

  const createCertificateMutation = useCreateCompanyCertificateMutation();

  const fetchCompanyOptions = useCompanyOptionsFetcher();

  const fetchPlacementOptions = useCompanyAllocationOptionsFetcher({ 
    status: "Active", 
    company_id: isSchoolManagement ? companyId : undefined 
  });

  const onSubmit = async (data: CompanyCertificateInput) => {
    if (!selectedFile) {
      return;
    }

    try {
      const formData = new FormData();
      formData.append("internship_placement_id", data.internship_placement_id || placementId);
      formData.append("certificate_file", selectedFile);

      await createCertificateMutation.mutateAsync(formData);
      router.push("/dashboard/company/certificates");
    } catch {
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

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              {isSchoolManagement && (
                <AsyncSelect
                  label="Pilih Perusahaan *"
                  placeholder="Ketik nama perusahaan..."
                  value={companyId}
                  initialLabel={companyLabel}
                  onChange={(val, opt) => {
                    setCompanyId(val);
                    setCompanyLabel(opt?.label || "");
                    // Reset student selection when company changes
                    setPlacementId("");
                    setPlacementLabel("");
                    setValue("internship_placement_id", "", { shouldValidate: true });
                  }}
                  fetchOptions={fetchCompanyOptions}
                />
              )}

              <AsyncSelect
                label="Pilih Siswa Magang *"
                placeholder={isSchoolManagement && !companyId ? "Pilih perusahaan terlebih dahulu..." : "Ketik nama siswa atau NIS..."}
                value={placementId}
                initialLabel={placementLabel}
                onChange={(val, opt) => {
                  setPlacementId(val);
                  setPlacementLabel(opt?.label || "");
                  setValue("internship_placement_id", val || "", { shouldValidate: true });
                }}
                fetchOptions={fetchPlacementOptions}
                disabled={isSchoolManagement && !companyId}
                error={errors.internship_placement_id?.message}
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-navy-internity">
                  Unggah Berkas Sertifikat (Hanya PDF) *
                </label>
                <div className="border-2 border-dashed border-slate-200 rounded-lg p-6 text-center hover:border-slate-500 transition-colors">
                  <Upload size={32} className="mx-auto text-slate-500 mb-2" />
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
                  <p className="text-xs text-slate-500 mt-1">Format yang didukung: PDF (Maks. 5MB)</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/company/certificates")} disabled={createCertificateMutation.isPending}>
                Batal
              </Button>
              <Button
                type="submit"
                variant="teal-internity"
                disabled={!placementId || !selectedFile || createCertificateMutation.isPending}
                isLoading={createCertificateMutation.isPending}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Save size={14} />
                Unggah Sertifikat
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}

