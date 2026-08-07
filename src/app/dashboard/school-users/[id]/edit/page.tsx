"use client";

import React, { useState, useEffect, useMemo, use } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Checkbox from "@/components/ui/Checkbox";
import { UserPlus, ArrowLeft } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { Role, ClassModel, Major } from "@/types";
import { useSchoolUserDetailQuery } from "@/hooks/queries/useSchoolUserQueries";
import { useUpdateSchoolUserMutation } from "@/hooks/mutations/useSchoolUserMutations";
import { useAssignableRolesQuery } from "@/hooks/queries/useRbacQueries";
import { useClassesQuery, useMajorsQuery } from "@/hooks/queries/useMajorClassQueries";

/**
 * Filter murni berdasarkan atribut `role_type` resmi backend Laravel ('school')
 */
const isSchoolRole = (r: Role) => {
  return r.role_type === "school";
};

const isKaprogRole = (roleName: string) => {
  const n = roleName.toLowerCase();
  return n.includes("kaprog") || n.includes("kaprodi") || n.includes("head of major") || n.includes("kepala program");
};

const isWaliKelasRole = (roleName: string) => {
  const n = roleName.toLowerCase();
  return n.includes("wali kelas") || n.includes("homeroom");
};

export default function EditSchoolUserPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const userId = resolvedParams.id;
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const canUpdate = hasPermission("school-users:update");

  useEffect(() => {
    setHeaderTitle("Edit Staf Sekolah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // TanStack Queries for Detail & Dropdowns
  const { data: userData, isLoading: isLoadingUser } = useSchoolUserDetailQuery(userId, canUpdate);
  const { data: rolesData, isLoading: isLoadingRoles } = useAssignableRolesQuery(canUpdate);
  const { data: classesData, isLoading: isLoadingClasses } = useClassesQuery({ per_page: 100 });
  const { data: majorsData, isLoading: isLoadingMajors } = useMajorsQuery({ per_page: 100 });

  const rolesList: Role[] = rolesData || [];
  const classesList: ClassModel[] = classesData?.data || [];
  const majorsList: Major[] = majorsData?.data || [];

  const schoolRoles = useMemo(() => {
    return (Array.isArray(rolesList) ? rolesList : []).filter((r) => isSchoolRole(r));
  }, [rolesList]);

  const isMetadataLoading = isLoadingUser || isLoadingRoles || isLoadingClasses || isLoadingMajors;

  // Form State
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone_number: "",
    password: "",
    password_confirmation: "",
    nip: "",
    selected_class_id: "",
    selected_major_id: "",
  });

  // Populate form state when user data is available
  useEffect(() => {
    if (userData) {
      const roleIds = (userData.roles || [])
        .map((r) => (typeof r === "string" ? 0 : r.id))
        .filter((id) => Boolean(id));

      const supervisor = userData.school_supervisor as Record<string, unknown> | null | undefined;
      const homeroomClass = supervisor?.homeroom_class as { id?: number; name?: string } | undefined;
      const nip = (supervisor?.employee_number as string) || (userData.profile?.nip as string) || userData.employee_number || "";

      setFormData({
        name: userData.full_name || "",
        email: userData.email || "",
        phone_number: userData.phone_number || "",
        password: "",
        password_confirmation: "",
        nip: nip,
        selected_class_id: homeroomClass?.id ? String(homeroomClass.id) : "",
        selected_major_id: "",
      });

      setSelectedRoleIds(roleIds);
    }
  }, [userData]);

  const selectedRoles = useMemo(() => {
    return schoolRoles.filter((r: Role) => selectedRoleIds.includes(r.id));
  }, [schoolRoles, selectedRoleIds]);

  const showClassField = useMemo(() => {
    return selectedRoles.some((r) => isWaliKelasRole(r.name));
  }, [selectedRoles]);

  const showMajorField = useMemo(() => {
    return selectedRoles.some((r) => isKaprogRole(r.name));
  }, [selectedRoles]);

  const handleRoleToggle = (roleId: number) => {
    setSelectedRoleIds((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]
    );
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // TanStack Mutation for Update School User
  const updateSchoolUserMutation = useUpdateSchoolUserMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRoleIds.length === 0) return;

    const payload: Record<string, unknown> = {
      name: formData.name,
      email: formData.email,
      phone_number: formData.phone_number,
      role_ids: selectedRoleIds,
    };

    if (formData.password) {
      payload.password = formData.password;
      payload.password_confirmation = formData.password_confirmation;
    }

    if (formData.nip) payload.nip = formData.nip;
    if (showClassField && formData.selected_class_id) payload.class_id = Number(formData.selected_class_id);
    if (showMajorField && formData.selected_major_id) payload.major_id = Number(formData.selected_major_id);

    try {
      await updateSchoolUserMutation.mutateAsync({ id: userId, payload });
      router.push("/dashboard/school-users");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school-users">
      <div className="w-full space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Edit Staf Sekolah"
          subtitle="Perbarui profil, peranan/jabatan, serta penugasan staf sekolah."
          icon={UserPlus}
          action={
            <Button
              variant="outline"
              onClick={() => router.push("/dashboard/school-users")}
              className="flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft size={16} /> Kembali
            </Button>
          }
        />

        <form onSubmit={handleSubmit} className="bg-white border border-border p-6 rounded-lg shadow-2xs space-y-6">
          {/* Main Account Info */}
          <div className="space-y-4">
            <h3 className="font-bold text-navy border-b border-border pb-2 uppercase text-xs tracking-wider">
              Informasi Akun Staf
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Nama Lengkap *"
                placeholder="Masukkan nama lengkap staf..."
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
              />

              <Input
                label="Email Resmi *"
                type="email"
                placeholder="contoh: guru@sekolah.sch.id"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
              />

              <Input
                label="Nomor Telepon / WhatsApp"
                placeholder="contoh: 08123456789"
                value={formData.phone_number}
                onChange={(e) => handleInputChange("phone_number", e.target.value)}
              />

              <Input
                label="NIP / NUPTK"
                placeholder="Masukkan Nomor Induk Pegawai..."
                value={formData.nip}
                onChange={(e) => handleInputChange("nip", e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <Input
                label="Kata Sandi Baru (Opsional)"
                type="password"
                placeholder="Biarkan kosong jika tidak diubah..."
                value={formData.password}
                onChange={(e) => handleInputChange("password", e.target.value)}
              />

              <Input
                label="Konfirmasi Kata Sandi Baru"
                type="password"
                placeholder="Ulangi kata sandi baru di atas..."
                value={formData.password_confirmation}
                onChange={(e) => handleInputChange("password_confirmation", e.target.value)}
              />
            </div>
          </div>

          {/* Role Selection */}
          <div className="space-y-4 pt-4 border-t border-border">
            <h3 className="font-bold text-navy uppercase text-xs tracking-wider">Peran / Jabatan Sekolah *</h3>
            <p className="text-xs text-text-muted">Pilih satu atau lebih peran yang diampu oleh staf ini.</p>

            {isMetadataLoading ? (
              <p className="text-xs text-text-muted">Memuat data staf sekolah...</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {schoolRoles.map((role) => (
                  <label
                    key={role.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                      selectedRoleIds.includes(role.id)
                        ? "bg-teal/10 border-teal font-semibold text-teal"
                        : "bg-white border-border hover:bg-bg text-navy"
                    }`}
                  >
                    <Checkbox
                      checked={selectedRoleIds.includes(role.id)}
                      onChange={() => handleRoleToggle(role.id)}
                    />
                    <span>{role.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Role-Specific Conditional Dropdowns */}
          {(showClassField || showMajorField) && (
            <div className="space-y-4 pt-4 border-t border-border">
              <h3 className="font-bold text-navy uppercase text-xs tracking-wider">Penugasan Khusus</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {showClassField && (
                  <Select
                    label="Pilih Rombel Kelas Wali *"
                    value={formData.selected_class_id}
                    onChange={(e) => handleInputChange("selected_class_id", e.target.value)}
                    options={[
                      { value: "", label: "-- Pilih Kelas Wali --" },
                      ...classesList.map((c) => ({ value: String(c.id), label: c.name })),
                    ]}
                  />
                )}

                {showMajorField && (
                  <Select
                    label="Pilih Jurusan Kaprog *"
                    value={formData.selected_major_id}
                    onChange={(e) => handleInputChange("selected_major_id", e.target.value)}
                    options={[
                      { value: "", label: "-- Pilih Jurusan Kaprog --" },
                      ...majorsList.map((m) => ({ value: String(m.id), label: m.name })),
                    ]}
                  />
                )}
              </div>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-6 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.push("/dashboard/school-users")}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              disabled={selectedRoleIds.length === 0 || updateSchoolUserMutation.isPending}
              isLoading={updateSchoolUserMutation.isPending}
              className="cursor-pointer"
            >
              Simpan Perubahan Staf
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
