import { RoleAdmin } from "@/types";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";
import { Shield, GraduationCap, Briefcase, User, Users, ChevronRight, Trash2 } from "lucide-react";

interface RbacCardComponentProps {
  roles: RoleAdmin[];
  canUpdate?: boolean;
  canDelete: boolean;
  onEdit: (role: RoleAdmin) => void;
  onDelete: (role: RoleAdmin) => void;
}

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
        classes: "bg-red-50 text-red-700 border-red-200",
        icon: <Shield size={18} className="text-red-600" />,
      };
    }
    if (t === "school") {
      return {
        label: "Akademik SMK",
        classes: "bg-blue-50 text-blue-700 border-blue-200",
        icon: <GraduationCap size={18} className="text-blue-600" />,
      };
    }
    if (t === "company") {
      return {
        label: "Mitra Industri",
        classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
        icon: <Briefcase size={18} className="text-emerald-600" />,
      };
    }
    if (t === "student") {
      return {
        label: "Peserta PKL",
        classes: "bg-violet-50 text-violet-700 border-violet-200",
        icon: <User size={18} className="text-violet-600" />,
      };
    }
    if (t === "guardian") {
      return {
        label: "Wali Siswa",
        classes: "bg-amber-50 text-amber-700 border-amber-200",
        icon: <Users size={18} className="text-amber-600" />,
      };
    }
    return {
      label: "Umum",
      classes: "bg-zinc-50 text-zinc-700 border-zinc-200",
      icon: <Shield size={18} className="text-zinc-600" />,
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
        const roleRecord = role as unknown as Record<string, unknown>;
        const permissionsList = (role.permissions || roleRecord.permission_ids || []) as unknown[];

        return (
          <div
            key={role.id}
            className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-zinc-300 hover:-translate-y-0.5 transition duration-200 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="rounded-md bg-zinc-50 border border-zinc-100 p-2.5">
                  {config.icon}
                </div>
                <span className={`text-sm font-bold px-2.5 py-1 rounded border uppercase tracking-wider ${config.classes}`}>
                  {config.label}
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="text-lg md:text-xl font-extrabold text-zinc-950 tracking-tight">{role.name}</h3>
                <p className="text-sm md:text-base text-zinc-500 font-medium leading-relaxed line-clamp-2 min-h-10">
                  {role.description || "Tidak ada deskripsi peran."}
                </p>
              </div>

              {/* Permissions Preview */}
              <div className="space-y-2 border-t border-zinc-100 pt-3">
                <span className="block text-zinc-400 font-bold uppercase tracking-wider text-sm">Wewenang Modul</span>
                {role.name === "Super Admin" ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-sm font-bold text-amber-700 uppercase tracking-wide">
                    Akses Penuh (Bypass)
                  </span>
                ) : permissionsList.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {permissionsList.slice(0, 3).map((p, idx) => {
                      const codeStr = getPermissionCode(p);
                      return (
                        <span key={idx} className="font-mono text-zinc-600 bg-zinc-50 border border-zinc-200 px-2 py-0.5 rounded text-sm font-bold tracking-tight">
                          {codeStr || `Perm #${idx + 1}`}
                        </span>
                      );
                    })}
                    {permissionsList.length > 3 && (
                      <span className="font-mono text-zinc-400 bg-zinc-50 border border-zinc-100 px-2 py-0.5 rounded text-sm font-bold">
                        +{permissionsList.length - 3} lainnya
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-sm text-zinc-400 italic block font-medium">
                    Belum ada wewenang dikonfigurasi.
                  </span>
                )}
              </div>
            </div>

            <div className="flex gap-2 w-full pt-3 border-t border-zinc-100">
              <PermissionGate canAccess={canUpdate}>
                <Button
                  variant="outline"
                  size="md"
                  className="flex-1 justify-center"
                  onClick={() => onEdit(role)}
                >
                  Kelola Hak Akses
                  <ChevronRight size={14} />
                </Button>
              </PermissionGate>

              {role.name !== "Super Admin"  && (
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
        <div className="col-span-full text-center py-12 text-zinc-500 font-semibold bg-white border border-zinc-200 rounded-lg">
          Tidak ada data peran pengguna yang terdeteksi.
        </div>
      )}
    </div>
  );
}
