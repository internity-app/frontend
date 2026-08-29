import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { Loader2, Edit2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { usePagination } from "@/hooks";
import { useStudentQuestionnairesQuery } from "@/hooks/queries/useStudentQuestionnaireQueries";

import { useRouter } from "next/navigation";

export default function StudentQuestionnaireTableComponent() {
  const router = useRouter();
  const { currentPage, perPage, setPaginationMeta, goToPage, setPerPage } = usePagination();

  const { data: response, isLoading } = useStudentQuestionnairesQuery({ page: currentPage, per_page: perPage });

  React.useEffect(() => {
    if (response?.meta) {
      setPaginationMeta({
        current_page: response.meta.current_page,
        last_page: response.meta.last_page,
        total: response.meta.total,
        per_page: response.meta.per_page,
      });
    }
  }, [response, setPaginationMeta]);

  const questionnaires = response?.data || [];

  return (
    <div className="rounded-lg border border-border bg-white shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="w-auto">
            <TableRow>
              <TableHead className="w-auto">Judul Kuesioner</TableHead>
              <TableHead className="w-auto">Status</TableHead>
              <TableHead className="w-auto">Tanggal Dibuat</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center">
                  <div className="flex flex-col items-center justify-center text-text-muted">
                    <Loader2 className="h-6 w-6 animate-spin mb-2" />
                    <span>Memuat data...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : questionnaires.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center text-text-muted">
                  Belum ada kuesioner yang tersedia.
                </TableCell>
              </TableRow>
            ) : (
              questionnaires.map((q) => (
                <TableRow key={q.id}>
                  <TableCell className="font-medium text-navy">{q.title}</TableCell>
                  <TableCell>
                    <Badge variant={q.is_active ? "success" : "neutral"}>
                      {q.is_active ? "Aktif" : "Tidak Aktif"}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {q.created_at ? new Date(q.created_at).toLocaleDateString("id-ID", { day: '2-digit', month: 'short', year: 'numeric' }) : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => router.push(`/dashboard/student/questionnaire/${q.id}`)}>
                      <Edit2 size={14} className="mr-2" /> Isi Kuesioner
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <TablePagination
          current_page={currentPage}
          last_page={response?.meta?.last_page || 1}
          total={response?.meta?.total || 0}
          per_page={perPage}
          dataCount={questionnaires.length}
          onPageChange={goToPage}
          onPerPageChange={setPerPage}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}

