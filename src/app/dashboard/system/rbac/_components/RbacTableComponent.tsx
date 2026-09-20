import { RoleAdmin, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";
import { Shield, GraduationCap, Briefcase, User, Users, Edit2, Trash2, Info } from "lucide-react";
import { ROLE_IDS } from "@/constants";

interface RbacTableComponentProps {
  roles: RoleAdmin[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate?: boolean;
  canDelete: boolean;
  onEdit: (role: RoleAdmin) => void;
  onDelete: (role: RoleAdmin) => void;
}

type BadgeVariant = "danger" | "info" | "success" | "warning" | "neutral";

export function RbacTableComponent({
  roles,
  isLoading,
  error = null,
  canUpdate = true,
  canDelete,
  onEdit,
  onDelete,
}: RbacTableComponentProps) {
  const getRoleBadgeConfig = (type?: string) => {
    const t = type?.toLowerCase() ?? "";
    if (t === "admin") {
      return {
        label: "Admin Sistem",
        variant: "danger" as BadgeVariant,
        icon: <Shield size={14} className="text-red-600" />,
      };
    }
    if (t === "school") {
      return {
        label: "Akademik SMK",
        variant: "info" as BadgeVariant,
        icon: <GraduationCap size={14} className="text-blue-700" />,
      };
    }
    if (t === "company") {
      return {
        label: "Mitra Industri",
        variant: "success" as BadgeVariant,
        icon: <Briefcase size={14} className="text-emerald-500" />,
      };
    }
    if (t === "student") {
      return {
        label: "Peserta PKL",
        variant: "info" as BadgeVariant,
        icon: <User size={14} className="text-teal-internity" />,
      };
    }
    if (t === "guardian") {
      return {
        label: "Wali Siswa",
        variant: "warning" as BadgeVariant,
        icon: <Users size={14} className="text-amber-500" />,
      };
    }
    return {
      label: "Umum",
      variant: "neutral" as BadgeVariant,
      icon: <Shield size={14} className="text-slate-500" />,
    };
  };


  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="text-center w-12">No</TableHead>
          <TableHead className="w-1/4">Nama Peran</TableHead>
          <TableHead className="w-40">Tipe Kategori</TableHead>
          <TableHead className="hidden md:table-cell">Deskripsi Peran</TableHead>
          <TableHead className="w-48 text-center">Matriks Otorisasi</TableHead>
          <TableHead className="text-right w-28">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="py-20 text-center text-slate-500 italic">
              Memuat data peran pengguna...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : roles.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="py-20 text-center text-slate-500 italic">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-slate-500/50" />
                <span>Tidak ada peran pengguna ditemukan.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          roles.map((role: RoleAdmin, index: number) => {
            const rowNumber = index + 1;
            const config = getRoleBadgeConfig(role.role_type);
            const permissionsList = role.permissions || [];

            return (
              <TableRow key={role.id}>
                <TableCell className="text-center w-12 font-mono font-medium text-slate-500">
                  {rowNumber}
                </TableCell>
                <TableCell>
                  <span className="font-bold text-navy-internity block">{role.name}</span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    {config.icon}
                    <Badge variant={config.variant} className="font-bold">
                      {config.label}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell text-slate-500 text-xs leading-relaxed max-w-sm truncate">
                  {role.description || <span className="italic">Tidak ada deskripsi</span>}
                </TableCell>
                <TableCell className="text-center">
                  {role.id === ROLE_IDS.SUPER_ADMIN ? (
                    <Badge variant="warning" className="font-bold">Akses Penuh</Badge>
                  ) : permissionsList.length > 0 ? (
                    <div className="flex items-center justify-center gap-1.5 flex-wrap">
                      <span className="font-mono text-navy-internity bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded text-xs font-bold">
                        {permissionsList.length} Hak Akses
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500 italic">0 Akses</span>
                  )}
                </TableCell>
                <TableCell className="text-right w-28">
                  <div className="flex justify-end items-center gap-1.5">
                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => onEdit(role)}
                        title="Kelola Peran & Matriks"
                      >
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    </PermissionGate>

                    {role.id !== ROLE_IDS.SUPER_ADMIN && (
                      <PermissionGate canAccess={canDelete}>
                        <Button
                          variant="danger"
                          size="icon-sm"
                          onClick={() => onDelete(role)}
                          title="Hapus Peran"
                        >
                          <Trash2 size={13} />
                        </Button>
                      </PermissionGate>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
