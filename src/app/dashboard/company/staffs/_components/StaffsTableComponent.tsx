
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Trash2, UserCheck, Building2, MapPin } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

import { AxiosError } from "axios";
import { CompanySupervisor, ApiErrorResponse } from "@/types";

interface StaffsTableComponentProps {
  staffs: CompanySupervisor[];
  isLoading?: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate: boolean;
  canDelete: boolean;
  showCompanyColumn?: boolean;
  onEdit: (staff: CompanySupervisor) => void;
  onDelete: (id: number | string) => void;
}

export function StaffsTableComponent({
  staffs,
  isLoading,
  error,
  canUpdate,
  canDelete,
  showCompanyColumn = false,
  onEdit,
  onDelete,
}: StaffsTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">Nama Staf / User</TableHead>
          <TableHead className="w-auto">Role Hak Akses</TableHead>
          {showCompanyColumn && <TableHead className="w-auto">Perusahaan</TableHead>}
          <TableHead className="w-auto">Jabatan / Position</TableHead>
          <TableHead className="w-auto">Email / Kontak</TableHead>
          <TableHead className="w-auto">Cabang Ditugaskan</TableHead>
          <TableHead className="w-auto">Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={showCompanyColumn ? 8 : 7} className="text-center py-8 text-slate-500 text-xs">
              Memuat data staf pembimbing...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={showCompanyColumn ? 8 : 7} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : staffs.length === 0 ? (
          <TableRow>
            <TableCell colSpan={showCompanyColumn ? 8 : 7} className="text-center py-8 text-slate-500 text-xs">
              Belum ada data staf pembimbing.
            </TableCell>
          </TableRow>
        ) : (
          staffs.map((staff, idx) => {
            const id = staff.id || idx;
          const name = staff.full_name || staff.username || "-";
          const email = staff.email || "-";
          const position = staff.position || "-";
          const companyName = staff.company?.name || "-";

          const roleName = staff.role?.name || "Pembimbing Perusahaan";

          const branches = staff.company_branches || [];
          const branchNames = branches.length > 0 
            ? branches.map(b => b.name).join(", ") 
            : "Semua Cabang";
          const isActive = staff.is_active !== false;

          return (
            <TableRow key={id}>
              <TableCell className="font-semibold text-navy-internity">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-teal-internity/10 text-teal-internity shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-navy-internity">{name}</span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="neutral">
                  {roleName}
                </Badge>
              </TableCell>
              {showCompanyColumn && (
                <TableCell>
                  <div className="flex items-center gap-1 text-slate-500">
                    <Building2 className="w-3.5 h-3.5 text-slate-500/70" />
                    <span>{companyName}</span>
                  </div>
                </TableCell>
              )}
              <TableCell className="font-medium text-slate-500">{position}</TableCell>
              <TableCell className="text-slate-500">{email}</TableCell>
              <TableCell>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <MapPin className="w-3.5 h-3.5 text-slate-500/70 shrink-0" />
                  <span>{branchNames}</span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant={isActive ? "success" : "neutral"}>
                  {isActive ? "Aktif" : "Non-aktif"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <PermissionGate canAccess={canUpdate}>
                    <Button variant="outline" size="icon-sm" onClick={() => onEdit(staff)} title="Edit Staf">
                      <Edit2 size={13} className="text-amber-500" />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button variant="danger" size="icon-sm" onClick={() => onDelete(id)} title="Hapus Staf">
                      <Trash2 size={13} />
                    </Button>
                  </PermissionGate>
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
