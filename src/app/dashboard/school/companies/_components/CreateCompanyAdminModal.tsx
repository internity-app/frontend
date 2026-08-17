import React, { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AsyncSelect from "@/components/ui/AsyncSelect";
import { useCreateUserMutation } from "@/hooks/mutations/useUserMutations";
import { useAssignableRolesQuery } from "@/hooks/queries/useUserQueries";
import { companyService } from "@/services";
import { UserPayload } from "@/types";

const companyAdminSchema = z.object({
  username: z.string().min(3, "Username minimal 3 karakter"),
  full_name: z.string().min(1, "Nama lengkap wajib diisi"),
  email: z.string().email("Format email tidak valid"),
  phone_number: z.string().optional(),
  position: z.string().optional(),
  password: z.string().min(6, "Password minimal 6 karakter"),
  company_id: z.coerce.number().min(1, "Perusahaan wajib dipilih"),
});

type CompanyAdminInput = z.infer<typeof companyAdminSchema>;

interface CreateCompanyAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreateCompanyAdminModal({ isOpen, onClose }: CreateCompanyAdminModalProps) {
  const [companyLabel, setCompanyLabel] = useState("");
  
  const { data: rolesRes, isLoading: isRolesLoading } = useAssignableRolesQuery();
  const createUserMutation = useCreateUserMutation();

  const adminPerusahaanRole = useMemo(() => {
    // If data is array of roles
    return Array.isArray(rolesRes) 
      ? rolesRes.find((r) => r.name === "Admin Perusahaan")
      : undefined;
  }, [rolesRes]);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<CompanyAdminInput>({
    resolver: zodResolver(companyAdminSchema),
    defaultValues: {
      username: "",
      full_name: "",
      email: "",
      phone_number: "",
      position: "",
      password: "",
      company_id: 0,
    },
  });

  const companyId = useWatch({
    control,
    name: "company_id",
  });

  const fetchCompanyOptions = async ({ search: query, per_page = 20 }: { search: string, per_page?: number }) => {
    const res = await companyService.getCompanies({ search: query, per_page });
    const list = res.data?.data || [];
    return list.map((c) => ({
      value: String(c.id),
      label: c.name,
    }));
  };

  const onSubmit = async (data: CompanyAdminInput) => {
    if (!adminPerusahaanRole) return;

    const payload: UserPayload = {
      username: data.username,
      full_name: data.full_name,
      email: data.email,
      phone_number: data.phone_number || undefined,
      position: data.position || null,
      password: data.password,
      role_ids: [adminPerusahaanRole.id],
      company_id: data.company_id,
    };

    try {
      await createUserMutation.mutateAsync(payload);
      reset();
      setCompanyLabel("");
      onClose();
    } catch {
      // Error handled by mutation hook
    }
  };

  const handleClose = () => {
    reset();
    setCompanyLabel("");
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Buat Akun Admin Perusahaan"
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Helper info alert */}
        <div className="bg-blue/10 border-l-4 border-blue p-3 text-sm text-blue rounded-r-md">
          Akun ini akan langsung ditetapkan sebagai Admin Perusahaan dan otomatis tertaut dengan perusahaan yang dipilih.
        </div>

        <div>
          <AsyncSelect
            label="Perusahaan Mitra *"
            placeholder="Cari nama perusahaan..."
            value={companyId || ""}
            initialLabel={companyLabel}
            onChange={(val, opt) => {
              setValue("company_id", Number(val));
              setCompanyLabel(opt?.label || "");
            }}
            fetchOptions={fetchCompanyOptions}
            error={errors.company_id?.message}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Nama Lengkap *"
            placeholder="Masukkan nama lengkap"
            {...register("full_name")}
            error={errors.full_name?.message}
          />
          <Input
            label="Username *"
            placeholder="Masukkan username unik"
            {...register("username")}
            error={errors.username?.message}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Alamat Email *"
            type="email"
            placeholder="nama@perusahaan.com"
            {...register("email")}
            error={errors.email?.message}
          />
          <Input
            label="Nomor Telepon / WhatsApp"
            placeholder="Contoh: 08123456789"
            {...register("phone_number")}
            error={errors.phone_number?.message}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Jabatan / Posisi"
            placeholder="Contoh: HR Manager"
            {...register("position")}
            error={errors.position?.message}
          />
          <Input
            label="Kata Sandi (Password) *"
            type="password"
            placeholder="Minimal 6 karakter"
            {...register("password")}
            error={errors.password?.message}
          />
        </div>

        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-border">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            disabled={createUserMutation.isPending}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="solid"
            isLoading={createUserMutation.isPending}
            disabled={createUserMutation.isPending || isRolesLoading || !adminPerusahaanRole}
          >
            Buat Akun Admin
          </Button>
        </div>
      </form>
    </Modal>
  );
}
