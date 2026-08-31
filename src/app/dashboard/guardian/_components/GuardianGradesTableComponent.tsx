"use client";

import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { Loader2, Download } from "lucide-react";
import Button from "@/components/ui/Button";
import { usePagination } from "@/hooks";
import { useStudentCertificatesQuery } from "@/hooks/queries/useStudentCertificateQueries";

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

  const certificates = response?.data || [];

  return (
    <div className="rounded-lg border border-border bg-white shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="w-auto">
            <TableRow>
              <TableHead className="w-16 text-center">No</TableHead>
              <TableHead className="w-auto">Info Siswa</TableHead>
              <TableHead className="w-auto">No. Sertifikat</TableHead>
              <TableHead className="w-auto">Tipe</TableHead>
              <TableHead className="w-auto">Tanggal Terbit</TableHead>
              <TableHead className="w-auto">Nilai Akhir</TableHead>
              <TableHead className="w-auto">Predikat</TableHead>
              <TableHead className="w-auto">Status</TableHead>
              <TableHead className="w-auto text-right">Sertifikat</TableHead>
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
                  <TableCell className="font-mono">
                    <h1 className="font-semibold text-navy">
                      {cert.internship_placement?.student?.user?.full_name ?? "-"}
                    </h1>
                    <p className="text-xs text-text-muted">
                      NIS: {cert.internship_placement?.student?.student_number ?? "-"} | {cert.internship_placement?.student?.class?.name ?? "-"}
                    </p>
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
                        cert.status === "Active" || cert.status === "Signed" || cert.status === "Issued" ? "success" :
                        cert.status === "Revoked" ? "danger" : "warning"
                      }
                    >
                      {(() => {
                        const statusLabels: Record<string, string> = {
                          Draft: "Draf",
                          Active: "Aktif",
                          Revoked: "Ditarik",
                        };
                        return statusLabels[cert.status] || cert.status;
                      })()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {cert.file?.url ? (
                      <a
                        href={cert.file.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Button 
                          variant="outline" 
                          size="sm"
                        >
                          <Download size={14} className="mr-2" /> Unduh
                        </Button>
                      </a>
                    ) : (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        disabled
                      >
                        <Download size={14} className="mr-2" /> Unduh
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
