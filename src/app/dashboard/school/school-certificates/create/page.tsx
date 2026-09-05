"use client";

import React, { useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { generateCertificateSchema, GenerateCertificateInput } from "@/schemas";
import Button from "@/components/ui/Button";
import AsyncSelect from "@/components/ui/AsyncSelect";
import { Plus, Award } from "lucide-react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { InternshipPlacement } from "@/types";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";
import { useGenerateSchoolCertificateMutation } from "@/hooks/mutations/useSchoolCertificateMutations";

export default function CreateSchoolCertificatePage() {
  const router = useRouter();
  const { hasPermission } = useAuthStore();
  
  const canCreate = hasPermission("certificates:create");

  const {
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<GenerateCertificateInput>({
    resolver: zodResolver(generateCertificateSchema),
    defaultValues: {
      internship_placement_id: "",
    },
  });

  const [generatePlacementId, setGeneratePlacementId] = useState("");
  const [generatePlacementLabel, setGeneratePlacementLabel] = useState("");

  const generateCertificateMutation = useGenerateSchoolCertificateMutation();
  const { data: placementsData } = usePlacementsQuery({ status: "Active", per_page: 20 });
  const placements = useMemo(() => placementsData?.data || [], [placementsData?.data]);

  const fetchPlacementOptions = useCallback(async ({ search: query }: { search: string }) => {
    const q = query.toLowerCase();
    const filtered = query
      ? placements.filter((p: InternshipPlacement) =>
          (p.student?.full_name?.toLowerCase() || "").includes(q) ||
          (p.student?.student_number?.toLowerCase() || "").includes(q) ||
          (p.company?.name?.toLowerCase() || "").includes(q)
        )
      : placements;
    return filtered.map((p: InternshipPlacement) => ({
      value: String(p.id),
      label: `${p.student?.full_name ?? `#${p.student_id}`} (NIS: ${p.student?.student_number ?? "-"}) — ${p.company?.name ?? "Industri"}`,
    }));
  }, [placements]);

  const handleGenerateCertificate = async (data: GenerateCertificateInput) => {
    try {
      const pid = String(data.internship_placement_id || generatePlacementId);
      await generateCertificateMutation.mutateAsync({ internship_placement_id: pid });
      router.push("/dashboard/school/school-certificates");
    } catch (err: unknown) {
      console.error(err);
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/school/school-certificates">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Terbitkan Draf Sertifikat"
          subtitle="Terbitkan draf sertifikat kelulusan PKL untuk siswa yang telah menyelesaikan program."
          icon={Award}
          backUrl="/dashboard/school/school-certificates"
        />

        <div className="bg-white border border-border p-6 rounded-lg shadow-sm max-w-full">
          <form noValidate onSubmit={handleSubmit(handleGenerateCertificate)} className="space-y-6">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-navy">Pilih Siswa Magang</h3>
              <p className="text-sm text-text-muted">
                Pilih siswa magang yang telah menyelesaikan program PKL untuk menerbitkan draf sertifikat kelulusan resmi.
              </p>
            </div>

            <AsyncSelect
              label="Siswa Magang *"
              placeholder="Ketik nama siswa atau NIS..."
              value={generatePlacementId}
              initialLabel={generatePlacementLabel}
              onChange={(val, opt) => {
                setGeneratePlacementId(val);
                setGeneratePlacementLabel(opt?.label || "");
                setValue("internship_placement_id", val || "");
              }}
              fetchOptions={fetchPlacementOptions}
              error={errors.internship_placement_id?.message}
            />

            <div className="flex justify-end gap-3 pt-6 border-t border-border">
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/school/school-certificates")}>
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                disabled={!generatePlacementId || generateCertificateMutation.isPending}
                isLoading={generateCertificateMutation.isPending}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Plus size={16} /> Terbitkan Draf
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
