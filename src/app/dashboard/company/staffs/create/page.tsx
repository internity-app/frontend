"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyStaffSchema, CompanyStaffInput } from "@/schemas";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { companyService } from "@/services";
import { toast } from "@/lib/toast";
import { Company, CompanyBranch, CompanySupervisorPayload } from "@/types";
import { Users, Save, X, Building2, UserPlus, UserCheck } from "lucide-react";
import { useCreateCompanyStaffMutation } from "@/hooks/mutations/useCompanyMutations";

export default function CreateCompanyStaffPage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryCompanyId = searchParams.get("company_id");
  const companyId = user?.company_id || user?.profile?.company_id;
  const isSchoolManagement = hasRole("Super Admin") || user?.profile?.type === "Personel Sekolah";
  const userProfileCompId = companyId ? String(companyId) : null;

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(
    queryCompanyId || userProfileCompId || ""
  );
  const [companyName, setCompanyName] = useState("");

  const [branches, setBranches] = useState<CompanyBranch[]>([]);

  const canCreate = hasPermission("company-staffs:create");
  const createStaffMutation = useCreateCompanyStaffMutation();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<CompanyStaffInput>({
    resolver: zodResolver(companyStaffSchema),
    defaultValues: {
      full_name: "",
      username: "",
      email: "",
      password: "",
      company_branch_ids: [],
      position: "Pembimbing Lapangan",
      phone: "",
    },
  });

  const watchedValues = useWatch({ control });
  const selectedBranchIds = watchedValues.company_branch_ids;

  useEffect(() => {
    if (!selectedCompanyId) {
      (async () => setBranches([]))();
      return;
    }
    let isMounted = true;
    const fetchBranches = async () => {
      try {
        const res = await companyService.getBranches({ company_id: selectedCompanyId });
        const list = res.data?.data || [];
        if (isMounted) {
          setBranches(list);
        }
      } catch (err) {
        console.error("Gagal mengambil daftar cabang:", err);
      }
    };
    fetchBranches();
    return () => {
      isMounted = false;
    };
  }, [selectedCompanyId]);

  const fetchCompanyOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await companyService.getSchoolCompanies({ search: query, per_page });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({
      value: String(c.id),
      label: c.name,
    }));
  }, []);

  const handleToggleBranch = (branchId: number) => {
    const prev = selectedBranchIds || [];
    const newArr = prev.includes(branchId) ? prev.filter((id) => id !== branchId) : [...prev, branchId];
    setValue("company_branch_ids", newArr, { shouldValidate: true });
  };

  const onSubmit = async (data: CompanyStaffInput) => {
    if (!selectedCompanyId) {
      toast.error("Perusahaan mitra wajib dipilih.");
      return;
    }

    try {
      const staffPayload: CompanySupervisorPayload = {
        full_name: data.full_name,
        username: data.username,
        email: data.email,
        password: data.password,
        phone: data.phone,
        position: data.position,
        company_id: Number(selectedCompanyId),
        company_branch_ids: data.company_branch_ids,
      };

      await createStaffMutation.mutateAsync(staffPayload);
      router.push(`/dashboard/company/staffs${selectedCompanyId ? `?company_id=${selectedCompanyId}` : ""}`);
    } catch (err: unknown) {
      console.error("Gagal menambahkan staf pembimbing:", err);
    }
  };

  if (!isSchoolManagement && !userProfileCompId && !authLoading) {
    return (
      <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/staffs">
        <div className="flex h-[50vh] items-center justify-center p-6 text-center">
          <div className="max-w-md space-y-3">
            <Building2 size={40} className="mx-auto text-text-muted" />
            <h3 className="text-lg font-bold text-navy">Perusahaan Belum Terhubung</h3>
            <p className="text-sm text-text-muted">
              Akun Anda belum ditautkan ke perusahaan mitra manapun. Silakan hubungi Administrator Sekolah.
            </p>
            <div className="pt-2">
              <Button variant="solid" size="sm" onClick={() => router.push("/dashboard/companies")}>
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/staffs">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Staf Pembimbing Perusahaan"
          subtitle="Buat akun dan profil staf pembimbing perusahaan mitra dalam satu langkah."
          backUrl={`/dashboard/company/staffs${selectedCompanyId ? `?company_id=${selectedCompanyId}` : ""}`}
          icon={Users}
        />

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit, (formErrors) => {
              const firstKey = Object.keys(formErrors)[0];
              const firstErr = formErrors[firstKey as keyof typeof formErrors];
              if (firstErr?.message) {
                toast.error(String(firstErr.message));
              } else {
                toast.error("Mohon periksa kembali kelengkapan form.");
              }
            })}
            className="space-y-6"
          >
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-2">
                <Building2 size={16} className="text-text-muted" />
                Instansi Perusahaan Mitra
              </h4>

              {isSchoolManagement && !queryCompanyId && !userProfileCompId ? (
                <AsyncSelect
                  label="Pilih Perusahaan Mitra *"
                  placeholder="Ketik nama perusahaan..."
                  value={selectedCompanyId}
                  initialLabel={companyName}
                  onChange={(val, opt) => {
                    setSelectedCompanyId(val);
                    setCompanyName(opt?.label || "");
                  }}
                  fetchOptions={fetchCompanyOptions}
                />
              ) : (
                <div className="p-3.5 rounded-xl border border-border bg-bg flex items-center justify-between">
                  <div>
                    <span className="text-xs text-text-muted font-medium">Perusahaan Mitra:</span>
                    <p className="text-sm font-bold text-navy flex items-center gap-2 mt-0.5">
                      <Building2 size={16} className="text-primary" />
                      {companyName || `Perusahaan ID #${selectedCompanyId}`}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4 pt-4 border-t border-border">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-2">
                  <UserPlus size={16} className="text-primary" />
                  Informasi Akun Pengguna Baru
                </h4>
                <span className="text-xs font-semibold text-text-muted bg-bg px-2 py-0.5 rounded">
                  Akun &amp; Profil Terbuat Sekaligus
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Input
                    label="Nama Lengkap Staf Pembimbing *"
                    type="text"
                    {...register("full_name")}
                    error={errors.full_name?.message}
                    placeholder="Contoh: Budi Santoso, S.Kom."
                  />
                </div>

                <div>
                  <Input
                    label="Username Akun *"
                    type="text"
                    {...register("username", {
                      onChange: (e) => {
                        e.target.value = e.target.value.toLowerCase().replace(/\s+/g, "");
                      },
                    })}
                    error={errors.username?.message}
                    placeholder="Contoh: budi_pembimbing"
                  />
                </div>

                <div>
                  <Input
                    label="Alamat Email *"
                    type="email"
                    {...register("email")}
                    error={errors.email?.message}
                    placeholder="budi@perusahaan.com"
                  />
                </div>

                <div>
                  <Input
                    label="Nomor Telepon / WhatsApp"
                    type="text"
                    {...register("phone")}
                    error={errors.phone?.message}
                    placeholder="081234567890"
                  />
                </div>

                <div className="md:col-span-2">
                  <Input
                    label="Password Akun *"
                    type="password"
                    {...register("password")}
                    error={errors.password?.message}
                    placeholder="Minimal 8 karakter"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-border">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-2">
                  <UserCheck size={16} className="text-text-muted" />
                  Jabatan &amp; Penugasan Cabang Lapangan
                </h4>
                <span className="text-xs font-bold text-teal bg-teal/10 px-2.5 py-1 rounded-full border border-teal/20">
                  Role: Pembimbing Perusahaan (Otomatis)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Input
                    label="Jabatan / Position *"
                    type="text"
                    {...register("position")}
                    error={errors.position?.message}
                    placeholder="Contoh: Senior Developer / Pembimbing Lapangan"
                  />
                </div>

                {branches.length > 0 && (
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-bold text-navy flex flex-col">
                      Penugasan Cabang Perusahaan *
                      {errors.company_branch_ids && (
                        <span className="text-xs text-danger mt-1 font-normal">{errors.company_branch_ids.message}</span>
                      )}
                    </label>
                    <div className={`grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 rounded-xl border ${errors.company_branch_ids ? 'border-danger bg-danger/5' : 'border-border bg-bg'}`}>
                      {branches.map((b) => {
                        const bId = Number(b.id);
                        const isChecked = selectedBranchIds?.includes(bId) || false;
                        return (
                          <label
                            key={bId}
                            onClick={() => handleToggleBranch(bId)}
                            className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition ${
                              isChecked
                                ? "border-primary bg-primary/5 text-primary"
                                : "border-border bg-white text-navy hover:border-text-muted/30"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}}
                              className="rounded text-primary focus:ring-primary h-4 w-4"
                            />
                            <span className="truncate">{(b.name as string) || `Cabang #${bId}`}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => router.push(`/dashboard/company/staffs${selectedCompanyId ? `?company_id=${selectedCompanyId}` : ""}`)}
                disabled={createStaffMutation.isPending}
                className="flex items-center gap-1.5"
              >
                <X size={14} />
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                size="sm"
                isLoading={createStaffMutation.isPending}
                className="flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Save size={14} />
                Simpan Staf Pembimbing
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
