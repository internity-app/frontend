"use client";

import React, { useEffect, useState, use, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";

import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { Building2, Save, X, RefreshCw } from "lucide-react";
import { toast } from "@/lib/toast";

import { Company, CompanySupervisor } from "@/types";
import { useCompanyDetailQuery } from "@/hooks/queries/useCompanyQueries";
import { useUpdateCompanyMutation } from "@/hooks/mutations/useCompanyMutations";
import { companyService } from "@/services";

export default function EditCompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const companyId = resolvedParams.id;
  const { hasPermission } = useAuthStore();

  const router = useRouter();

  // Company Form Fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [studentQuota, setStudentQuota] = useState(0);
  const [partnershipStatus, setPartnershipStatus] = useState("Active");
  const [adminSupervisorId, setAdminSupervisorId] = useState<string>("");
  const [adminSupervisorLabel, setAdminSupervisorLabel] = useState<string>("Terpilih");
  const canUpdate = hasPermission("companies:update");

  const { data: companyDetail, isLoading: isDetailLoading } = useCompanyDetailQuery(companyId);
  const updateCompanyMutation = useUpdateCompanyMutation();

  const fetchAdminOptions = useCallback(async ({ search: searchQuery, per_page = 20 }: { search: string, per_page?: number }): Promise<AsyncSelectOption[]> => {
    try {
      const res = await companyService.getSchoolCompanySupervisors(companyId, {
        search: searchQuery || undefined,
        per_page,
      });
      const list = res.data?.data || [];
      return list
        .filter((staff: CompanySupervisor) => staff.role?.name?.toLowerCase().includes("admin perusahaan"))
        .map((staff: CompanySupervisor) => ({
          value: String(staff.id),
          label: staff.full_name || staff.username || "Unknown Admin",
        }));
    } catch {
      return [];
    }
  }, [companyId]);


  // Populate company detail on query load
  useEffect(() => {
    const init = async () => {
      if (companyDetail) {
        setName(companyDetail.name || "");
        setEmail(companyDetail.email ?? "");
        setWebsite(companyDetail.website ?? "");
        setStudentQuota(companyDetail.student_quota ?? 0);
        setPartnershipStatus(companyDetail.partnership_status ?? "Active");
        if (companyDetail.admin_supervisor_id) {
          setAdminSupervisorId(String(companyDetail.admin_supervisor_id));
          if (companyDetail.admin_supervisor) {
            setAdminSupervisorLabel(companyDetail.admin_supervisor.full_name || companyDetail.admin_supervisor.username || "Terpilih");
          }
        }
      }
    };
    init();
  }, [companyDetail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Nama perusahaan wajib diisi.");
      return;
    }

    if (studentQuota < 0) {
      toast.error("Kuota penerimaan siswa minimal adalah 0.");
      return;
    }

    try {
      await updateCompanyMutation.mutateAsync({
        id: companyId,
        payload: {
          name: name.trim(),
          email: email.trim() || undefined,
          website: website.trim() || undefined,
          student_quota: studentQuota,
          partnership_status: partnershipStatus,
          admin_supervisor_id: adminSupervisorId ? Number(adminSupervisorId) : null,
        } as Partial<Company>,
      });

      router.push("/dashboard/school/companies");
    } catch {
      // Global interceptor will handle error
    }
  };

  if (isDetailLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-text-muted gap-2">
        <RefreshCw size={24} className="animate-spin text-teal" />
        <span className="text-xs font-medium">Memuat data mitra perusahaan...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/companies">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Edit Perusahaan: ${companyDetail?.name || ""}`}
          subtitle="Ubah informasi profil instansi/perusahaan, kuota penempatan, serta status kerjasama."
          backUrl="/dashboard/school/companies"
          icon={Building2}
        />

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-2">
                Profil Instansi & Perusahaan
              </h4>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Input
                    label="Nama Instansi / Perusahaan *"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="cth. PT. Solusi Teknologi Nusantara"
                    required
                  />
                </div>
                <div>
                  <Input
                    label="Email Kantor Pusat (Opsional)"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="cth. contact@perusahaan.com"
                  />
                </div>

                <div>
                  <Input
                    label="Website Resmi (Opsional)"
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="cth. www.perusahaan.com"
                  />
                </div>

                <div>
                  <Input
                    label="Kuota Penerimaan Siswa *"
                    type="number"
                    min={0}
                    value={studentQuota}
                    onChange={(e) => setStudentQuota(Math.max(0, parseInt(e.target.value) || 0))}
                    required
                  />
                </div>



                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-navy">
                    Status Kemitraan <span className="text-danger">*</span>
                  </label>
                  <Select
                    value={partnershipStatus}
                    onChange={(e) => setPartnershipStatus(e.target.value)}
                    options={[
                      { value: "Active", label: "Perusahaan Aktif" },
                      { value: "Pending", label: "Pending" },
                      { value: "Expired", label: "Expired" },
                      { value: "Suspended", label: "Suspended" }
                    ]}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-border">
              <h4 className="text-sm font-bold text-navy uppercase tracking-wider pb-2 border-b border-border">
                Pengaturan Admin Perusahaan
              </h4>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <AsyncSelect
                    label="Pilih Admin Utama Perusahaan (Opsional)"
                    placeholder="Ketik untuk mencari admin..."
                    value={adminSupervisorId}
                    initialLabel={adminSupervisorLabel}
                    onChange={(val, opt) => {
                      setAdminSupervisorId(val);
                      if (opt) setAdminSupervisorLabel(opt.label);
                    }}
                    fetchOptions={fetchAdminOptions}
                  />
                  <p className="text-xs text-text-muted mt-1">
                    Hanya staf yang memiliki peran &quot;Admin Perusahaan&quot; yang akan muncul di pilihan ini.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => router.push("/dashboard/school/companies")}
                disabled={updateCompanyMutation.isPending}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <X size={14} />
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="solid"
                  size="sm"
                  isLoading={updateCompanyMutation.isPending}
                  className="flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Perubahan
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>

      </div>
    </PermissionGate>
  );
}