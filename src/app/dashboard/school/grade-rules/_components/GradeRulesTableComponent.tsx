import { AxiosError } from "axios";
import { GradeRule, ApiErrorResponse } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import { Edit2, Trash2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface GradeRulesTableComponentProps {
  rules: GradeRule[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (rule: GradeRule) => void;
  onDelete: (rule: GradeRule) => void;
  error?: AxiosError<ApiErrorResponse> | null;
}

export function GradeRulesTableComponent({
  rules,
  isLoading,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  error,
}: GradeRulesTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">Predikat</TableHead>
          <TableHead className="w-auto">Rentang Nilai</TableHead>
          <TableHead className="w-auto">Deskripsi</TableHead>
          <TableHead className="text-center">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-10 text-slate-500 italic">
              Memuat data aturan predikat...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : rules.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-10 text-slate-500 italic">
              Belum ada aturan predikat yang terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          rules.map((rule) => (
            <TableRow key={rule.id}>
              <TableCell className="font-bold text-navy-internity">
                {rule.predicate}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-navy-internity">{rule.min_score}</span>
                  <span className="text-slate-500 text-xs">sampai</span>
                  <span className="font-mono text-sm bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-navy-internity">{rule.max_score}</span>
                </div>
              </TableCell>
              <TableCell className="text-slate-500 text-sm max-w-sm truncate">
                {rule.description || "-"}
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-center gap-1.5">
                  <PermissionGate canAccess={canUpdate}>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() => onEdit(rule)}
                      title="Edit Predikat"
                    >
                      <Edit2 size={13} className="text-amber-500" />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button
                      variant="danger"
                      size="icon-sm"
                      onClick={() => onDelete(rule)}
                      title="Hapus Predikat"
                    >
                      <Trash2 size={13} />
                    </Button>
                  </PermissionGate>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
