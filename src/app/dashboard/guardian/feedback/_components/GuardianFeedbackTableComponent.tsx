"use client";

import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { Loader2, Edit2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { usePagination } from "@/hooks";
import { useStudentFeedbacksQuery } from "@/hooks/queries/student/questionnairesFeedbacksQueries";
import { useRouter } from "next/navigation";

export default function GuardianFeedbackTableComponent() {
  const router = useRouter();
  const { currentPage, perPage, setPaginationMeta, goToPage, setPerPage } = usePagination();

  const { data: fResponse, isLoading, error } = useStudentFeedbacksQuery({ page: currentPage, per_page: perPage });

  const feedbacks = fResponse?.data || [];

  React.useEffect(() => {
    if (fResponse?.meta) {
      setPaginationMeta(fResponse.meta);
    }
  }, [fResponse, setPaginationMeta]);

  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="w-auto">
            <TableRow>
              <TableHead className="w-12 text-center">No</TableHead>
              <TableHead className="w-auto">Judul Feedback / Survei</TableHead>
              <TableHead className="w-auto">Status</TableHead>
              <TableHead className="w-auto">Tanggal Dibuat</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center">
                  <div className="flex flex-col items-center justify-center text-slate-500">
                    <Loader2 className="h-6 w-6 animate-spin mb-2" />
                    <span>Memuat data feedback...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-red-600">
                  Gagal memuat data feedback. Silakan coba kembali.
                </TableCell>
              </TableRow>
            ) : feedbacks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-slate-500">
                  Belum ada feedback atau survei kepuasan yang tersedia untuk Anda.
                </TableCell>
              </TableRow>
            ) : (
              feedbacks.map((item, idx) => (
                <TableRow key={item.id}>
                  <TableCell className="text-center font-mono text-xs text-slate-500 font-medium">
                    {(currentPage - 1) * perPage + idx + 1}
                  </TableCell>
                  <TableCell className="font-medium text-navy-internity">{item.title}</TableCell>
                  <TableCell>
                    <Badge variant={item.is_active !== false ? "success" : "neutral"}>
                      {item.is_active !== false ? "Aktif" : "Draft"}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {item.created_at
                      ? new Date(item.created_at).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() =>
                        router.push(`/dashboard/guardian/feedback/${item.id}`)
                      }
                      title="Buka Feedback"
                    >
                      <Edit2 size={13} className="text-amber-500" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <TablePagination
          current_page={currentPage}
          last_page={fResponse?.meta?.last_page || 1}
          total={fResponse?.meta?.total || 0}
          per_page={perPage}
          dataCount={feedbacks.length}
          onPageChange={goToPage}
          onPerPageChange={setPerPage}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
