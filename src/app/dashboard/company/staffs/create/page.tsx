"use client";

import { useState, useMemo } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyStaffSchema, CompanyStaffInput } from "@/schemas";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Checkbox from "@/components/ui/Checkbox";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { CompanyBranch, } from "@/types";
import { Users, Save,  Building2, UserPlus, UserCheck, AlertTriangle } from "lucide-react";
import { useCreateCompanyStaffMutation } from "@/hooks/mutations/company/supervisorsMutations";
import { useCompanyBranchesQuery } from "@/hooks/queries/company/branchesQueries";
import { useCompanyOptionsFetcher } from "@/hooks/queries/global/selectOptionsQueries";
import { ROLE_IDS } from "@/constants/roles";

export default function CreateCompanyStaffPage() {
  const { user, hasPermission, hasRole, hasRoleType, isLoading: authLoading } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryCompanyId = searchParams.get("company_id");
  const companyId = user?.company_id || user?.profile?.company_id;
  const isSchoolManagement = hasRole(ROLE_IDS.SUPER_ADMIN) || hasRoleType("school");
  const userProfileCompId = companyId ? String(companyId) : null;

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(
    queryCompanyId || userProfileCompId || ""
  );
  const [companyName, setCompanyName] = useState("");

  const { data: branchesData } = useCompanyBranchesQuery(
    selectedCompanyId ? { company_id: selectedCompanyId, per_page: 50 } : undefined,
    Boolean(selectedCompanyId)
  );
  const branches: CompanyBranch[] = useMemo(() => branchesData?.data || [], [branchesData?.data]);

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

  const fetchCompanyOptions = useCompanyOptionsFetcher();

  const handleToggleBranch = (branchId: number) => {
    const prev = selectedBranchIds || [];
    const newArr = prev.includes(branchId) ? prev.filter((id) => id !== branchId) : [...prev, branchId];
    setValue("company_branch_ids", newArr, { shouldValidate: true });
  };

  const onSubmit = async (data: CompanyStaffInput) => {
    if (!selectedCompanyId) {
      return;
    }

    try {
      const staffPayload: CompanyStaffInput = {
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
    } catch {
    }
  };

  if (!isSchoolManagement && !userProfileCompId && !authLoading) {
    return (
      <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/staffs">
        <div className="flex h-[50vh] items-center justify-center p-6 text-center">
          <div className="max-w-md space-y-3">
            <Building2 size={40} className="mx-auto text-slate-500" />
            <h3 className="text-lg font-bold text-navy-internity">Perusahaan Belum Terhubung</h3>
            <p className="text-sm text-slate-500">
              Akun Anda belum ditautkan ke perusahaan mitra manapun. Silakan hubungi Administrator Sekolah.
            </p>
            <div className="pt-2">
              <Button variant="teal-internity" size="sm" onClick={() => router.push("/dashboard/school/companies")}>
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

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
          >
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <Building2 size={16} className="text-slate-500" />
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
                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500 font-medium">Perusahaan Mitra:</span>
                    <p className="text-sm font-bold text-navy-internity flex items-center gap-2 mt-0.5">
                      <Building2 size={16} className="text-teal-internity" />
                      {companyName || `Perusahaan ID #${selectedCompanyId}`}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                  <UserPlus size={16} className="text-teal-internity" />
                  Informasi Akun Pengguna Baru
                </h4>
                <span className="text-xs font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded">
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

            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                  <UserCheck size={16} className="text-slate-500" />
                  Jabatan &amp; Penugasan Cabang Lapangan
                </h4>
                <span className="text-xs font-bold text-teal-internity bg-teal-internity/10 px-2.5 py-1 rounded-full border border-teal-internity/20">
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

                {branches.length > 0 ? (
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-bold text-navy-internity flex flex-col">
                      Penugasan Cabang Perusahaan *
                      {errors.company_branch_ids && (
                        <span className="text-xs text-red-600 mt-1 font-normal">{errors.company_branch_ids.message}</span>
                      )}
                    </label>
                    <div className={`grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 rounded-lg border ${errors.company_branch_ids ? 'border-red-600 bg-red-600/5' : 'border-slate-200 bg-slate-50'}`}>
                      {branches.map((b) => {
                        const bId = Number(b.id);
                        const isChecked = selectedBranchIds?.includes(bId) || false;
                        return (
                          <div
                            key={bId}
                            className={`p-2.5 rounded-lg border text-xs font-semibold transition ${
                              isChecked
                                ? "border-teal-internity bg-teal-internity/5 text-teal-internity"
                                : "border-slate-200 bg-white text-navy-internity hover:border-slate-500/30"
                            }`}
                          >
                            <Checkbox
                              id={`branch-${bId}`}
                              label={(b.name as string) || `Cabang #${bId}`}
                              checked={isChecked}
                              onChange={() => handleToggleBranch(bId)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-bold text-navy-internity flex flex-col">
                      Penugasan Cabang Perusahaan *
                    </label>
                    <div className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-red-600 text-sm flex flex-col gap-1">
                      <span className="font-semibold flex items-center gap-1.5"><AlertTriangle size={16} /> Data Cabang Tidak Ditemukan</span>
                      <span>Perusahaan ini belum memiliki cabang. Anda wajib menambahkan minimal 1 Cabang Perusahaan terlebih dahulu di menu Profil Perusahaan sebelum dapat membuat Staf Pembimbing.</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(`/dashboard/company/staffs${selectedCompanyId ? `?company_id=${selectedCompanyId}` : ""}`)}
                disabled={createStaffMutation.isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="teal-internity"
                disabled={branches.length === 0}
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






