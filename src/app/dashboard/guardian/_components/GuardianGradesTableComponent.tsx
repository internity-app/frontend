"use client";

import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { Loader2, Download } from "lucide-react";
import Button from "@/components/ui/Button";
import { usePagination } from "@/hooks";
import { useStudentCertificatesQuery } from "@/hooks/queries/useStudentCertificateQueries";
import { certificateService } from "@/services/certificateService";

export default function GuardianGradesTableComponent() {
  const { currentPage, perPage, setPaginationMeta, goToPage, setPerPage } = usePagination();

  const { data: response, isLoading } = useStudentCertificatesQuery({ page: currentPage, per_page: perPage });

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

  const handleDownload = async (id: number | string) => {
    try {
      const res = await certificateService.downloadCertificate(id);
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Sertifikat_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
    }
  };

  const certificates = response?.data || [];

  return (
    <div className="rounded-lg border border-border bg-white shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-center">No</TableHead>
              <TableHead>Siswa</TableHead>
              <TableHead>NIS</TableHead>
              <TableHead>Kelas & Jurusan</TableHead>
              <TableHead>No. Sertifikat</TableHead>
              <TableHead>Tipe</TableHead>
              <TableHead>Tanggal Terbit</TableHead>
              <TableHead>Nilai Akhir</TableHead>
              <TableHead>Predikat</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Sertifikat</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={11} className="h-32 text-center">
                  <div className="flex flex-col items-center justify-center text-text-muted">
                    <Loader2 className="h-6 w-6 animate-spin mb-2" />
                    <span>Memuat data...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : certificates.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="h-32 text-center text-text-muted">
                  Belum ada nilai atau sertifikat yang diterbitkan.
                </TableCell>
              </TableRow>
            ) : (
              certificates.map((cert, idx) => (
                <TableRow key={cert.id}>
                  <TableCell className="text-center text-text-muted">
                    {(currentPage - 1) * perPage + idx + 1}
                  </TableCell>
                  <TableCell className="font-semibold text-navy">
                    {cert.student_name ?? cert.student?.full_name ?? cert.placement_detail?.student?.user?.full_name ?? cert.internship_placement?.student?.user?.full_name ?? "-"}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {cert.student?.student_number ?? cert.placement_detail?.student?.student_number ?? cert.internship_placement?.student?.student_number ?? "-"}
                  </TableCell>
                  <TableCell className="text-sm">
                    {cert.student?.class?.name ?? cert.placement_detail?.student?.class?.name ?? cert.internship_placement?.student?.class?.name ?? "-"} ({cert.student?.class?.major?.name ?? cert.placement_detail?.student?.class?.major?.name ?? cert.internship_placement?.student?.class?.major?.name ?? "-"})
                  </TableCell>
                  <TableCell className="font-mono text-sm">{cert.certificate_number || "-"}</TableCell>
                  <TableCell>
                    <Badge variant="neutral">{cert.type || "PKL"}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {cert.issue_date ? new Date(cert.issue_date).toLocaleDateString("id-ID", { day: '2-digit', month: 'short', year: 'numeric' }) : "-"}
                  </TableCell>
                  <TableCell className="font-medium text-navy">
                    {cert.final_score !== null && cert.final_score !== undefined ? cert.final_score : "-"}
                  </TableCell>
                  <TableCell className="font-medium">
                    {cert.predicate || "-"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        cert.status === "Signed" || cert.status === "Issued" ? "success" :
                        cert.status === "Revoked" ? "danger" : "warning"
                      }
                    >
                      {cert.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleDownload(cert.id)}
                      disabled={cert.status !== "Signed" && cert.status !== "Issued"}
                    >
                      <Download size={14} className="mr-2" /> Unduh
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
          dataCount={certificates.length}
          onPageChange={goToPage}
          onPerPageChange={setPerPage}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
