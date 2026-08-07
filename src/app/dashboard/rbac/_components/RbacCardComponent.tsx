import { RoleAdmin } from "@/types";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import PermissionGate from "@/components/auth/PermissionGate";
import { Shield, GraduationCap, Briefcase, User, Users, Edit2, Trash2 } from "lucide-react";

interface RbacCardComponentProps {
  roles: RoleAdmin[];
  canUpdate?: boolean;
  canDelete: boolean;
  onEdit: (role: RoleAdmin) => void;
  onDelete: (role: RoleAdmin) => void;
}

type BadgeVariant = "danger" | "info" | "success" | "warning" | "neutral";

export function RbacCardComponent({
  roles,
  canUpdate = true,
  canDelete,
  onEdit,
  onDelete,
}: RbacCardComponentProps) {
  const getRoleBadgeConfig = (type?: string) => {
    const t = type?.toLowerCase() ?? "";
    if (t === "admin") {
      return {
        label: "Admin Sistem",
        variant: "danger" as BadgeVariant,
        icon: <Shield size={18} className="text-danger" />,
      };
    }
    if (t === "school") {
      return {
        label: "Akademik SMK",
        variant: "info" as BadgeVariant,
        icon: <GraduationCap size={18} className="text-blue" />,
      };
    }
    if (t === "company") {
      return {
        label: "Mitra Industri",
        variant: "success" as BadgeVariant,
        icon: <Briefcase size={18} className="text-success" />,
      };
    }
    if (t === "student") {
      return {
        label: "Peserta PKL",
        variant: "info" as BadgeVariant,
        icon: <User size={18} className="text-teal" />,
      };
    }
    if (t === "guardian") {
      return {
        label: "Wali Siswa",
        variant: "warning" as BadgeVariant,
        icon: <Users size={18} className="text-amber" />,
      };
    }
    return {
      label: "Umum",
      variant: "neutral" as BadgeVariant,
      icon: <Shield size={18} className="text-text-muted" />,
    };
  };

  const getPermissionCode = (p: unknown): string => {
    if (typeof p === "string") return p;
    if (typeof p === "object" && p !== null) {
      const obj = p as Record<string, unknown>;
      return String(obj.code || obj.name || obj.id || "");
    }
    return String(p || "");
  };

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {roles.map((role) => {
        const config = getRoleBadgeConfig(role.role_type);
        const permissionsList = role.permissions || [];

        return (
          <div
            key={role.id}
            className="rounded-lg border border-border bg-white p-5 shadow-2xs hover:shadow-md hover:border-border/80 transition duration-200 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="rounded-md bg-bg border border-border p-2.5">
                  {config.icon}
                </div>
                <Badge variant={config.variant} className="uppercase tracking-wider font-bold">
                  {config.label}
                </Badge>
              </div>

              <div className="space-y-2">
                <h3 className="text-lg md:text-xl font-extrabold text-navy tracking-tight">{role.name}</h3>
                <p className="text-sm text-text-muted font-medium leading-relaxed line-clamp-2 min-h-10">
                  {role.description || "Tidak ada deskripsi peran."}
                </p>
              </div>

              {/* Permissions Preview */}
              <div className="space-y-2 border-t border-border pt-3">
                <span className="block text-text-muted font-bold uppercase tracking-wider text-xs">Wewenang Modul</span>
                {role.name === "Super Admin" ? (
                  <Badge variant="warning" className="uppercase tracking-wide font-bold">
                    Akses Penuh (Bypass)
                  </Badge>
                ) : permissionsList.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {permissionsList.slice(0, 3).map((p, idx) => {
                      const codeStr = getPermissionCode(p);
                      return (
                        <span key={idx} className="font-mono text-navy bg-bg border border-border px-2 py-0.5 rounded text-xs font-bold tracking-tight">
                          {codeStr || `Perm #${idx + 1}`}
                        </span>
                      );
                    })}
                    {permissionsList.length > 3 && (
                      <span className="font-mono text-text-muted bg-bg border border-border px-2 py-0.5 rounded text-xs font-bold">
                        +{permissionsList.length - 3} lainnya
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-text-muted italic block font-medium">
                    Belum ada wewenang dikonfigurasi.
                  </span>
                )}
              </div>
            </div>

            <div className="flex gap-2 w-full pt-3 border-t border-border">
              <PermissionGate canAccess={canUpdate}>
                <Button
                  variant="outline"
                  size="md"
                  className="flex-1 justify-center gap-1.5"
                  onClick={() => onEdit(role)}
                >
                  <Edit2 size={13} className="text-amber" />
                  Kelola Hak Akses
                </Button>
              </PermissionGate>

              {role.name !== "Super Admin" && (
                <PermissionGate canAccess={canDelete}>
                  <Button
                    variant="danger"
                    size="icon"
                    onClick={() => onDelete(role)}
                    title="Hapus Peran"
                  >
                    <Trash2 size={14} />
                  </Button>
                </PermissionGate>
              )}
            </div>
          </div>
        );
      })}
      {roles.length === 0 && (
        <div className="col-span-full text-center py-12 text-text-muted font-semibold bg-white border border-border rounded-lg">
          Tidak ada data peran pengguna yang terdeteksi.
        </div>
      )}
    </div>
  );
}
