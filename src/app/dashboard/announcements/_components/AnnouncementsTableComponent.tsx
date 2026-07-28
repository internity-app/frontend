import React from "react";
import { Announcement } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, Megaphone, Calendar, FileText, Info } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface AnnouncementsTableComponentProps {
  announcements: Announcement[];
  isLoading?: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  currentPage?: number;
  perPage?: number;
  onEdit: (item: Announcement) => void;
  onDelete: (id: number | string) => void;
  onDetail: (item: Announcement) => void;
}

export function AnnouncementsTableComponent({
  announcements,
  isLoading = false,
  canUpdate,
  canDelete,
  currentPage = 1,
  perPage = 10,
  onEdit,
  onDelete,
  onDetail,
}: AnnouncementsTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="text-center w-12">No</TableHead>
          <TableHead>Judul & Tipe</TableHead>
          <TableHead>Penulis</TableHead>
          <TableHead>Target Sasaran</TableHead>
          <TableHead>Tanggal Terbit</TableHead>
          <TableHead className="text-center">Lampiran</TableHead>
          <TableHead className="text-right w-24">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {announcements.length === 0 && !isLoading ? (
          <TableRow>
            <TableCell colSpan={7} className="py-16 text-center text-zinc-400 italic">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-zinc-300" />
                <span>Belum ada pengumuman yang diterbitkan.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          announcements.map((item, index) => {
            const rowNumber = index + 1 + (currentPage - 1) * perPage;
            const rec = item as unknown as Record<string, unknown>;
            const isVacancy =
              item.title.toUpperCase().includes("[LOWONGAN]") ||
              item.title.toUpperCase().includes("LOWONGAN") ||
              item.content.toLowerCase().includes("lowongan");

            const targetText = item.target_major?.name || (rec.target_role as string) || (rec.target as string) || "Semua Jurusan";
            const publishDate = item.published_at
              ? new Date(item.published_at).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : "Draf";

            return (
              <TableRow key={item.id}>
                <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                  {rowNumber}
                </TableCell>

                <TableCell className="font-bold text-zinc-950">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-blue-600 shrink-0" />
                    <div>
                      <span>{item.title}</span>
                      <div className="mt-0.5">
                        <Badge variant={isVacancy ? "success" : "neutral"}>
                          {isVacancy ? "Lowongan DUDI" : "Pengumuman"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </TableCell>

                <TableCell className="text-sm font-semibold text-zinc-700">
                  {item.author?.full_name || "Sekolah"}
                </TableCell>

                <TableCell className="text-xs font-semibold text-zinc-600">
                  {targetText}
                </TableCell>

                <TableCell className="text-xs font-mono text-zinc-500">
                  <span className="flex items-center gap-1">
                    <Calendar size={13} className="text-zinc-400" />
                    {publishDate}
                  </span>
                </TableCell>

                <TableCell className="text-center text-xs font-semibold text-zinc-500">
                  {item.attachments && item.attachments.length > 0 ? (
                    <span className="inline-flex items-center gap-1 text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                      <FileText size={13} />
                      {item.attachments.length} Berkas
                    </span>
                  ) : (
                    "-"
                  )}
                </TableCell>

                <TableCell className="text-right">
                  <div className="flex justify-end items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDetail(item)}
                      title="Lihat Detail"
                    >
                      <Eye size={15} className="text-zinc-500" />
                    </Button>

                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onEdit(item)}
                        title="Edit Pengumuman"
                      >
                        <Edit2 size={15} className="text-blue-600" />
                      </Button>
                    </PermissionGate>

                    <PermissionGate canAccess={canDelete}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onDelete(item.id)}
                        title="Hapus Pengumuman"
                      >
                        <Trash2 size={15} className="text-red-500" />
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
