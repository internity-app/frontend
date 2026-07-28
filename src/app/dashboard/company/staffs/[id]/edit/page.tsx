"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Users, Save, X, Building2, ShieldAlert, UserCheck } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { companyService } from "@/services";

export default function EditStaffPage() {
  const { hasPermission, hasRole, hasRoleType, isLoading: authLoading } = useAuth();
  const isSchoolManagement = hasRole("Super Admin") || hasRoleType("school");
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");

  const id = params?.id ? String(params.id) : "";

  const [companyId, setCompanyId] = useState<number | string>(queryCompanyId || "");
  const [companyName, setCompanyName] = useState("");
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");

  // Position & Branches
  const [position, setPosition] = useState("");
  const [branches, setBranches] = useState<Record<string, unknown>[]>([]);
  const [selectedBranchIds, setSelectedBranchIds] = useState<number[]>([]);

  const [isDetailLoading, setIsDetailLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const canUpdate = hasRole("Super Admin") || hasPermission("company-staffs:update");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kelola Perusahaan > Edit Staf Pembimbing");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch staff detail via GET /api/v1/company/supervisors/{id}
  useEffect(() => {
    if (authLoading || !id) return;
    let isMounted = true;
    const fetchDetail = async () => {
      try {
        setIsDetailLoading(true);
        setIsError(false);

        const res = await companyService.getStaffById(id);
        const resObj = res.data as Record<string, unknown>;
        const data = (resObj?.data || resObj) as Record<string, unknown>;

        if (!isMounted) return;

        if (!data) {
          throw new Error("Data staf tidak ditemukan.");
        }

        const compObj = data.company as Record<string, unknown> | undefined;
        const userObj = data.user as Record<string, unknown> | undefined;
        const compIdToUse = (data.company_id as number) || (compObj?.id as number) || queryCompanyId || "";

        setCompanyId(compIdToUse);
        setCompanyName((compObj?.name as string) || "");
        setPosition((data.position as string) || (userObj?.position as string) || "");

        setStaffName(
          (data.full_name as string) ||
          (data.name as string) ||
          (userObj?.full_name as string) ||
          (userObj?.name as string) ||
          (data.username as string) ||
          "-"
        );
        setStaffEmail((data.email as string) || (userObj?.email as string) || "-");

        const existingBranches = (data.company_branches as Record<string, unknown>[]) || (data.companyBranches as Record<string, unknown>[]) || [];
        if (Array.isArray(existingBranches)) {
          setSelectedBranchIds(existingBranches.map((b) => Number(b.id)));
        }

        // Fetch company branches
        if (compIdToUse) {
          const branchRes = await companyService.getBranches({ company_id: compIdToUse });
          const branchObj = branchRes.data as Record<string, unknown>;
          const bList = Array.isArray(branchObj?.data) ? branchObj.data : (Array.isArray(branchRes.data) ? branchRes.data : []);
          if (isMounted) {
            setBranches(bList as Record<string, unknown>[]);
          }
        }
      } catch (err: unknown) {
        console.error("Gagal mengambil detail staf:", err);
        if (isMounted) setIsError(true);
      } finally {
        if (isMounted) setIsDetailLoading(false);
      }
    };

    fetchDetail();
    return () => { isMounted = false; };
  }, [id, authLoading, queryCompanyId]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  // Submit Handler: PUT /api/v1/company/supervisors/{id}
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (!position.trim()) {
      toast.error("Jabatan staf wajib diisi.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    try {
      const updatePayload = {
        position: position.trim(),
        company_branch_ids: selectedBranchIds
      };

      await companyService.updateStaff(id, updatePayload);

      toast.success("Data staf pembimbing berhasil diperbarui!");
      router.push(`/dashboard/company/staffs${companyId ? `?company_id=${companyId}` : ""}`);
    } catch (err: unknown) {
      console.error("Gagal memperbarui data staf:", err);
      toast.error(getErrorMessage(err));
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (isError || (!isDetailLoading && !staffName)) {
    return (
      <div className="p-8 text-center text-zinc-500">
        <p className="font-semibold text-lg">Gagal Memuat Detail Staf</p>
        <p className="text-sm mt-1">Data tidak ditemukan atau Anda tidak memiliki akses.</p>
        <Button variant="solid" size="sm" onClick={() => router.push("/dashboard/company/staffs")} className="mt-4">
          Kembali ke Daftar Staf
        </Button>
      </div>
    );
  }

  if (isSchoolManagement && !companyId) {
    return (
      <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/staffs">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-amber-800">Pilih Perusahaan Mitra Terlebih Dahulu</h3>
            <p className="text-sm text-amber-700 leading-relaxed">
              Silakan pilih perusahaan mitra yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button
                variant="solid"
                size="sm"
                onClick={() => router.push("/dashboard/companies")}
              >
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/staffs">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Sunting Staf: ${staffName}`}
          subtitle="Ubah informasi jabatan dan penugasan cabang untuk staf ini."
          backUrl={`/dashboard/company/staffs${companyId ? `?company_id=${companyId}` : ""}`}
          icon={Users}
        />

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          {isDetailLoading ? (
            <div className="p-8 text-center text-zinc-500 text-sm">Memuat data staf...</div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Informational Header */}
              <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/60 flex flex-wrap gap-4 items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Nama Staf & Email</p>
                  <p className="text-sm font-bold text-zinc-900">{staffName}</p>
                  <p className="text-xs text-zinc-600">{staffEmail}</p>
                </div>
                {companyName && (
                  <div className="text-right">
                    <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Perusahaan Mitra</p>
                    <p className="text-sm font-semibold text-zinc-800 flex items-center gap-1 justify-end">
                      <Building2 size={14} className="text-zinc-500" />
                      {companyName}
                    </p>
                  </div>
                )}
              </div>

              {/* Seksi Jabatan & Cabang */}
              <div className="space-y-4 pt-2">
                <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-100 pb-2 flex items-center gap-2">
                  <UserCheck size={16} className="text-zinc-600" />
                  Jabatan & Penugasan Cabang
                </h4>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Input
                      label="Jabatan / Position *"
                      type="text"
                      value={position}
                      onChange={(e) => setPosition(e.target.value)}
                      placeholder="cth. Pembimbing Lapangan / HRD Staff"
                      required
                    />
                  </div>

                  {branches.length > 0 && (
                    <div className="space-y-2 sm:col-span-2">
                      <label className="text-sm font-bold text-zinc-950">
                        Penugasan Cabang (Opsional - Kosongkan jika berlaku di seluruh cabang)
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/60">
                        {branches.map((b) => {
                          const bId = Number(b.id);
                          const isChecked = selectedBranchIds.includes(bId);
                          return (
                            <label key={bId} className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedBranchIds([...selectedBranchIds, bId]);
                                  } else {
                                    setSelectedBranchIds(selectedBranchIds.filter((id) => id !== bId));
                                  }
                                }}
                                className="h-4 w-4 rounded border-zinc-300 text-primary focus:ring-primary"
                              />
                              <span>{(b.name as string) || `Cabang ${bId}`}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-6 border-t border-zinc-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => router.push(`/dashboard/company/staffs${companyId ? `?company_id=${companyId}` : ""}`)}
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <X size={14} />
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="solid"
                  size="sm"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Save size={14} />
                  {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </PermissionGate>
  );
}