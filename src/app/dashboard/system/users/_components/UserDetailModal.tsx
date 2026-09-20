import Image from "next/image";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { getRoleCategory } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { useUserDetailQuery } from "@/hooks/queries/system/usersQueries";

interface UserDetailModalProps {
  userId: number | null;
  onClose: () => void;
}

type BadgeVariant = "danger" | "info" | "success" | "warning" | "neutral";

function getRoleBadgeVariant(roleName: string): BadgeVariant {
  const n = roleName.toLowerCase();
  if (n.includes("super admin")) return "danger";

  const category = getRoleCategory(roleName);
  switch (category) {
    case "sekolah":
      return "info";
    case "perusahaan":
      return "success";
    case "orang_tua":
      return "warning";
    case "siswa":
      return "info";
    default:
      return "neutral";
  }
}

export default function UserDetailModal({ userId, onClose }: UserDetailModalProps) {
  const { data: user, isLoading } = useUserDetailQuery(userId);

  if (!userId) return null;

  if (isLoading) {
    return (
      <Modal isOpen={!!userId} onClose={onClose} title="Detail Pengguna Sistem" size="md">
        <div className="flex items-center justify-center p-8">
          <Loader2 className="animate-spin text-teal-internity h-8 w-8" />
        </div>
      </Modal>
    );
  }

  if (!user) return null;

  const getInitials = (name: string) => {
    if (!name) return "U";
    const parts = name.trim().split(" ");
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return (
    <Modal
      isOpen={!!userId}
      onClose={onClose}
      title="Detail Pengguna Sistem"
      size="md"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-4 border-b border-slate-200 pb-4">
          {user.avatar ? (
            <Image src={user.avatar} alt={user.full_name} unoptimized width={64} height={64} className="h-16 w-16 rounded-full border border-slate-200 object-cover" />
          ) : (
            <div className="h-16 w-16 rounded-full bg-slate-50 border border-slate-200 text-navy-internity flex items-center justify-center font-bold text-lg select-none">
              {getInitials(user.full_name)}
            </div>
          )}
          <div>
            <h3 className="text-lg font-bold text-navy-internity">{user.full_name}</h3>
            <span className="text-sm text-slate-500 font-mono">@{user.username}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-sm">
          <div>
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Email</span>
            <span className="font-semibold text-navy-internity font-mono truncate block" title={user.email}>{user.email}</span>
          </div>
          <div>
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Nomor Telepon</span>
            <span className="font-semibold text-navy-internity">{user.phone_number || "-"}</span>
          </div>
          <div>
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Status Akun</span>
            <span className="mt-0.5 block">
              {user.is_active ? (
                <Badge variant="success">Aktif</Badge>
              ) : (
                <Badge variant="neutral">Nonaktif</Badge>
              )}
            </span>
          </div>
          <div className="col-span-2">
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Daftar Peran (Roles)</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {user.roles?.map((rObj) => {
                const rName = typeof rObj === "string" ? rObj : rObj.name;
                return (
                  <Badge key={rName} variant={getRoleBadgeVariant(rName)}>
                    {rName}
                  </Badge>
                );
              }) || "-"}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
          >
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}
