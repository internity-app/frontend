import { Geofence, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import { Edit2, Trash2, MapPin } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface GeofencesTableComponentProps {
  geofences: Geofence[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (id: number) => void;
  onDelete: (geofence: Geofence) => void;
}

export function GeofencesTableComponent({
  geofences,
  isLoading,
  error,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: GeofencesTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">Nama Titik</TableHead>
          <TableHead className="w-auto">Koordinat Latitude</TableHead>
          <TableHead className="w-auto">Koordinat Longitude</TableHead>
          <TableHead className="w-auto">Radius (Meter)</TableHead>
          <TableHead className="w-auto">Status Aktif</TableHead>
          <TableHead className="text-center">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-10 text-text-muted italic">
              Memuat data titik geofence...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-danger text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : geofences.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-10 text-text-muted italic">
              Belum ada titik koordinat (geofence) yang terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          geofences.map((gf: Geofence) => (
            <TableRow key={gf.id}>
              <TableCell className="font-bold text-navy">
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded bg-teal/10 text-teal shrink-0">
                    <MapPin size={16} />
                  </div>
                  <span>{gf.name || "Titik Utama"}</span>
                </div>
              </TableCell>
              <TableCell className="font-mono text-xs text-text-muted">
                {Number(gf.latitude).toFixed(6)}
              </TableCell>
              <TableCell className="font-mono text-xs text-text-muted">
                {Number(gf.longitude).toFixed(6)}
              </TableCell>
              <TableCell className="text-text-muted text-xs font-semibold">
                {gf.radius_meter} meter
              </TableCell>
              <TableCell>
                {gf.is_active ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-teal/10 text-teal border border-teal/20">
                    Aktif
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-warning/10 text-warning border border-warning/20">
                    Nonaktif
                  </span>
                )}
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-center gap-1.5">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${gf.latitude},${gf.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center rounded-md w-8 h-8 transition-colors hover:bg-bg text-blue"
                    title="Buka di Google Maps"
                  >
                    <MapPin size={13} />
                  </a>
                  <PermissionGate canAccess={canUpdate}>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() => onEdit(gf.id)}
                      title="Edit Geofence"
                    >
                      <Edit2 size={13} className="text-amber" />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button
                      variant="danger"
                      size="icon-sm"
                      onClick={() => onDelete(gf)}
                      title="Hapus Geofence"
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
