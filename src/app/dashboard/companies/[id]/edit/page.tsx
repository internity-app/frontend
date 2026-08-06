"use client";

import React, { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import CreateCompanyAdminModal from "../../_components/CreateCompanyAdminModal";
import { Building2, Save, X, Plus, RefreshCw } from "lucide-react";
import { toast } from "@/lib/toast";
import { companyService } from "@/services";
import { Company } from "@/types";
import { useCompanyDetailQuery } from "@/hooks/queries/useCompanyQueries";
import { useUpdateCompanyMutation } from "@/hooks/mutations/useCompanyMutations";

export default function EditCompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const companyId = resolvedParams.id;
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Company Form Fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [studentQuota, setStudentQuota] = useState(0);
  const [partnershipStatus, setPartnershipStatus] = useState("Active");
  const [adminSupervisorId, setAdminSupervisorId] = useState<string>("");
  const [supervisors, setSupervisors] = useState<Record<string, unknown>[]>([]);

  // Create Admin Modal state
  const [isCreateAdminModalOpen, setIsCreateAdminModalOpen] = useState(false);

  const canUpdate = hasPermission("companies:update");

  const { data: companyDetail, isLoading: isDetailLoading } = useCompanyDetailQuery(companyId);
  const updateCompanyMutation = useUpdateCompanyMutation();

  useEffect(() => {
    setHeaderTitle("Kelola Perusahaan > Edit Perusahaan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch supervisors for this company
  useEffect(() => {
    if (!companyId) return;
    let isMounted = true;
    const fetchSupervisors = async () => {
      try {
        const res = await companyService.getSupervisors({ company_id: companyId });
        const resObj = res.data as Record<string, unknown>;
        const list = Array.isArray(resObj?.data) ? resObj.data : (Array.isArray(res.data) ? res.data : []);
        if (isMounted) {
          setSupervisors(list as Record<string, unknown>[]);
        }
      } catch (err) {
        console.error("Gagal mengambil daftar pembimbing perusahaan:", err);
      }
    };
    fetchSupervisors();
    return () => { isMounted = false; };
  }, [companyId]);

  // Populate company detail on query load
  useEffect(() => {
    if (companyDetail) {
      setName(companyDetail.name || "");
      setDescription(companyDetail.description ?? "");
      setEmail(companyDetail.email ?? "");
      setWebsite(companyDetail.website ?? "");
      setStudentQuota(companyDetail.student_quota ?? 0);
      setPartnershipStatus(companyDetail.partnership_status ?? "Active");
      const compRec = companyDetail as unknown as Record<string, unknown>;
      setAdminSupervisorId(compRec.admin_supervisor_id ? String(compRec.admin_supervisor_id) : "");
    }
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
          description: description.trim() || undefined,
          email: email.trim() || undefined,
          website: website.trim() || undefined,
          student_quota: studentQuota,
          partnership_status: partnershipStatus,
          admin_supervisor_id: adminSupervisorId ? Number(adminSupervisorId) : null,
        } as Partial<Company>,
      });

      router.push("/dashboard/companies");
    } catch (err: unknown) {
      console.error("Gagal memperbarui perusahaan:", err);
    }
  };

  if (isDetailLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-zinc-500 gap-2">
        <RefreshCw size={24} className="animate-spin text-zinc-400" />
        <span className="text-xs font-medium">Memuat data mitra perusahaan...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/companies">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Sunting Kemitraan: ${companyDetail?.name || ""}`}
          subtitle="Ubah informasi profil instansi/mitra industri, kuota penempatan, serta status kerjasama."
          backUrl="/dashboard/companies"
          icon={Building2}
        />

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-2">
                Profil Instansi & Mitra Industri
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

                <div className="sm:col-span-2">
                  <Textarea
                    label="Deskripsi Perusahaan (Opsional)"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Deskripsi singkat mengenai profil instansi / bidang industri..."
                    rows={3}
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

                <div className="space-y-1.5 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm font-bold text-navy">
                      Penanggung Jawab / Admin Utama Perusahaan
                    </label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsCreateAdminModalOpen(true)}
                      className="gap-1.5 text-xs text-primary border-primary/30 hover:bg-primary/5 cursor-pointer"
                    >
                      <Plus size={14} />
                      Buat Akun Admin Perusahaan
                    </Button>
                  </div>
                  <Select
                    value={adminSupervisorId}
                    onChange={(e) => setAdminSupervisorId(e.target.value)}
                    options={[
                      { value: "", label: "-- Belum Dipilih (Khusus Staf ber-role Admin Perusahaan) --" },
                      ...supervisors
                        .filter((s) => {
                          const userObj = s.user as Record<string, unknown> | undefined;
                          const roleObj = (s.role as Record<string, unknown> | undefined) || (userObj?.role as Record<string, unknown> | undefined);
                          const roleName = (roleObj?.name as string) || (s.role_name as string) || "";
                          const pos = (s.position as string) || "";
                          return roleName === "Admin Perusahaan" || roleName.toLowerCase().includes("admin") || pos.toLowerCase().includes("admin");
                        })
                        .map((s) => ({
                          value: String(s.id),
                          label: `${(s.full_name as string) || (s.user as Record<string, unknown>)?.full_name || "Staf"} (${(s.position as string) || "Admin Perusahaan"})`
                        }))
                    ]}
                  />
                  <p className="text-xs text-text-muted">
                    Hanya menampilkan staf pembimbing yang memiliki peran <strong>Admin Perusahaan</strong>.
                  </p>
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

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => router.push("/dashboard/companies")}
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

        {/* Modal Buat Akun Admin Perusahaan Baru */}
        <CreateCompanyAdminModal
          isOpen={isCreateAdminModalOpen}
          onClose={() => setIsCreateAdminModalOpen(false)}
          companyId={Number(companyId)}
          onSuccess={async (newSupId) => {
            try {
              const res = await companyService.getSupervisors({ company_id: companyId });
              const resObj = res.data as Record<string, unknown>;
              const list = Array.isArray(resObj?.data) ? resObj.data : (Array.isArray(res.data) ? res.data : []);
              setSupervisors(list as Record<string, unknown>[]);
              setAdminSupervisorId(String(newSupId));
            } catch (err) {
              console.error("Gagal memperbarui data pembimbing:", err);
            }
          }}
        />
      </div>
    </PermissionGate>
  );
}