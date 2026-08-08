"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { userService } from "@/services";
import { toast } from "@/lib/toast";
import { Role, ApiErrorResponse } from "@/types";

interface CreateCompanyAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  companyId: number;
  onSuccess: (newSupervisorId: number, newSupervisorName: string) => void;
}

const adminSchema = z.object({
  fullName: z.string().min(1, "Nama lengkap wajib diisi"),
  username: z.string().min(3, "Username minimal 3 karakter"),
  email: z.string().email("Email tidak valid"),
  phone: z.string().optional(),
  position: z.string().optional(),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

type AdminFormInput = z.infer<typeof adminSchema>;

export default function CreateCompanyAdminModal({
  isOpen,
  onClose,
  companyId,
  onSuccess,
}: CreateCompanyAdminModalProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdminFormInput>({
    resolver: zodResolver(adminSchema),
    defaultValues: {
      fullName: "",
      username: "",
      email: "",
      phone: "",
      position: "Admin Perusahaan",
      password: "",
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset();
    }
  }, [isOpen, reset]);

  const createAdminMutation = useMutation<
    { id: number; name: string },
    AxiosError<ApiErrorResponse>,
    AdminFormInput
  >({
    mutationFn: async (data) => {
      // 1. Get Company Roles to find Admin Perusahaan role ID
      const rolesRes = await userService.getRoles();
      const rolesList = (rolesRes.data as unknown as { data?: { id: number; name: string; role_type: string }[] })?.data || (rolesRes.data as unknown as { id: number; name: string; role_type: string }[]) || [];
      
      const adminRole = rolesList.find(
        (r) => r.role_type === "company" && r.name === "Admin Perusahaan"
      ) || rolesList.find(
        (r) => r.role_type === "company" && r.name.toLowerCase().includes("admin")
      );

      if (!adminRole) {
        throw new Error("Peran Admin Perusahaan belum terkonfigurasi di sistem.");
      }

      // 2. Create User Account
      const userRes = await userService.createUser({
        full_name: data.fullName.trim(),
        username: data.username.trim(),
        email: data.email.trim(),
        phone_number: data.phone?.trim() || undefined,
        password: data.password.trim(),
        role_ids: [adminRole.id],
        company_id: companyId,
        position: data.position?.trim() || "Admin Perusahaan",
        is_active: true,
      });

      const createdUser = (userRes.data as { data?: { id?: number, user_id?: number, company_supervisor?: { id: number } } })?.data || (userRes.data as { id?: number, user_id?: number, company_supervisor?: { id: number } });
      const newSupId = Number(createdUser?.company_supervisor?.id || createdUser?.id || createdUser?.user_id);
      const newSupName = `${data.fullName} (${data.position?.trim() || "Admin Perusahaan"})`;

      return { id: newSupId, name: newSupName };
    },
    onSuccess: (data, variables) => {
      toast.success(`Akun Admin Perusahaan '${variables.fullName}' berhasil dibuat & dipilih!`);
      queryClient.invalidateQueries({ queryKey: ["supervisors"] });
      onSuccess(data.id, data.name);
      onClose();
    },
  });

  const onSubmit = (data: AdminFormInput) => {
    createAdminMutation.mutate(data);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Buat Akun Admin Perusahaan Baru"
      size="md"
      isSubmitting={createAdminMutation.isPending}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {createAdminMutation.isError && (
          <div className="p-3 bg-[#FBEAEA] border border-danger/20 text-danger text-xs rounded-md font-semibold">
            {createAdminMutation.error?.response?.data?.message || createAdminMutation.error?.message || "Gagal membuat akun Admin Perusahaan"}
          </div>
        )}

        <Input
          label="Nama Lengkap Penanggung Jawab *"
          type="text"
          {...register("fullName")}
          error={errors.fullName?.message}
          placeholder="cth. Budi Santoso, S.T."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Username Login *"
            type="text"
            {...register("username")}
            error={errors.username?.message}
            placeholder="cth. admin_ptsolusi"
          />

          <Input
            label="Email *"
            type="email"
            {...register("email")}
            error={errors.email?.message}
            placeholder="cth. admin@perusahaan.com"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="No. Telepon / HP (Opsional)"
            type="text"
            {...register("phone")}
            error={errors.phone?.message}
            placeholder="cth. 081234567890"
          />

          <Input
            label="Jabatan / Posisi (Opsional)"
            type="text"
            {...register("position")}
            error={errors.position?.message}
            placeholder="cth. HRD Manager / Admin Utama"
          />
        </div>

        <Input
          label="Password *"
          type="password"
          {...register("password")}
          error={errors.password?.message}
          placeholder="Minimal 6 karakter"
        />

        <p className="text-xs text-text-muted">
          Akun ini akan langsung didaftarkan dengan peran <strong>Admin Perusahaan</strong> pada perusahaan ini.
        </p>

        <div className="flex justify-end gap-3 pt-3 border-t border-border">
          <Button type="button" variant="ghost" onClick={onClose} disabled={createAdminMutation.isPending}>
            Batal
          </Button>
          <Button type="submit" variant="solid" isLoading={createAdminMutation.isPending}>
            Buat Akun & Pilih
          </Button>
        </div>
      </form>
    </Modal>
  );
}
