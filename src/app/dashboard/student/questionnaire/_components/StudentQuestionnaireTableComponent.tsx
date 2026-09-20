import React, { useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { Loader2, Edit2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { usePagination } from "@/hooks";
import { useStudentFeedbacksQuery } from "@/hooks/queries/student/questionnairesFeedbacksQueries";
import { useStudentQuestionnairesQuery } from "@/hooks/queries/student/questionnairesFeedbacksQueries";
import { useRouter } from "next/navigation";

export interface EvaluationItem {
  id: number;
  title: string;
  type: "questionnaire" | "feedback";
  is_active?: boolean;
  created_at?: string;
  target_role?: string;
  is_submitted?: boolean;
}

export default function StudentQuestionnaireTableComponent() {
  const router = useRouter();
  const { currentPage, perPage, setPaginationMeta, goToPage, setPerPage } = usePagination();

  const { data: qResponse, isLoading: isLoadingQ } = useStudentQuestionnairesQuery({ page: currentPage, per_page: perPage });
  const { data: fResponse, isLoading: isLoadingF } = useStudentFeedbacksQuery({ page: currentPage, per_page: perPage });

  const isLoading = isLoadingQ || isLoadingF;

  const combinedItems = useMemo<EvaluationItem[]>(() => {
    const qList: EvaluationItem[] = (qResponse?.data || []).map((q) => ({
      id: q.id,
      title: q.title,
      type: "questionnaire",
      is_active: q.is_active,
      created_at: q.created_at,
      is_submitted: q.is_submitted,
    }));

    const fList: EvaluationItem[] = (fResponse?.data || []).map((f) => ({
      id: f.id,
      title: f.title,
      type: "feedback",
      is_active: f.is_active,
      created_at: f.created_at,
      target_role: f.target_role,
      is_submitted: f.is_submitted,
    }));

    return [...qList, ...fList];
  }, [qResponse, fResponse]);

  const totalCount = (qResponse?.meta?.total || 0) + (fResponse?.meta?.total || 0);

  React.useEffect(() => {
    if (qResponse?.meta || fResponse?.meta) {
      const maxLastPage = Math.max(qResponse?.meta?.last_page || 1, fResponse?.meta?.last_page || 1);
      setPaginationMeta({
        current_page: currentPage,
        last_page: maxLastPage,
        total: totalCount,
        per_page: perPage,
      });
    }
  }, [qResponse, fResponse, currentPage, perPage, totalCount, setPaginationMeta]);

  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="w-auto">
            <TableRow>
              <TableHead className="w-12 text-center">No</TableHead>
              <TableHead className="w-auto">Judul Evaluasi / Kuesioner</TableHead>
              <TableHead className="w-auto">Kategori</TableHead>
              <TableHead className="w-auto">Status</TableHead>
              <TableHead className="w-auto">Tanggal Dibuat</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center">
                  <div className="flex flex-col items-center justify-center text-slate-500">
                    <Loader2 className="h-6 w-6 animate-spin mb-2" />
                    <span>Memuat data evaluasi...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : combinedItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                  Belum ada kuesioner atau evaluasi yang tersedia.
                </TableCell>
              </TableRow>
            ) : (
              combinedItems.map((item, idx) => (
                <TableRow key={`${item.type}_${item.id}`}>
                  <TableCell className="text-center font-mono text-xs text-slate-500 font-medium">
                    {(currentPage - 1) * perPage + idx + 1}
                  </TableCell>
                  <TableCell className="font-medium text-navy-internity">{item.title}</TableCell>
                  <TableCell>
                    {item.type === "questionnaire" ? (
                      <Badge variant="success">Evaluasi Perusahaan</Badge>
                    ) : (
                      <Badge variant="neutral">Feedback Sekolah</Badge>
                    )}
                  </TableCell>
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
                    {item.is_submitted ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          router.push(`/dashboard/student/questionnaire/${item.id}?type=${item.type}`)
                        }
                        className="text-slate-500 hover:bg-slate-50"
                      >
                        Lihat Jawaban
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() =>
                          router.push(`/dashboard/student/questionnaire/${item.id}?type=${item.type}`)
                        }
                        title={item.type === "questionnaire" ? "Isi Kuesioner" : "Isi Feedback"}
                      >
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <TablePagination
          current_page={currentPage}
          last_page={Math.max(qResponse?.meta?.last_page || 1, fResponse?.meta?.last_page || 1)}
          total={totalCount}
          per_page={perPage}
          dataCount={combinedItems.length}
          onPageChange={goToPage}
          onPerPageChange={setPerPage}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
