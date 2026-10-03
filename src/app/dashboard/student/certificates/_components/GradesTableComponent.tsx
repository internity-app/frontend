"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { Loader2, Download, Eye, Award } from "lucide-react";
import Button from "@/components/ui/Button";
import { Certificate, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { getStorageUrl, formatDate } from "@/lib/utils";


interface GradesTableComponentProps {
  certificates: Certificate[];
  isLoading?: boolean;
  currentPage: number;
  perPage: number;
  error?: AxiosError<ApiErrorResponse> | Error | null;
}

export function GradesTableComponent({
  certificates,
  isLoading = false,
  currentPage,
  perPage,
  error,
}: GradesTableComponentProps) {
  const router = useRouter();

  const getPredicateBadge = (predicate?: string | null) => {
    if (!predicate) return <span className="text-xs text-slate-500 font-mono">-</span>;
    const p = predicate.toUpperCase();
    if (p.includes("A") || p.includes("SANGAT BAIK") || p.includes("MEMUASKAN")) {
      return <Badge variant="success">{predicate}</Badge>;
    }
    if (p.includes("B") || p.includes("BAIK")) {
      return <Badge variant="info">{predicate}</Badge>;
    }
    if (p.includes("C") || p.includes("CUKUP")) {
      return <Badge variant="warning">{predicate}</Badge>;
    }
    return <Badge variant="neutral">{predicate}</Badge>;
  };

  const getStatusBadge = (status?: string | null) => {
    if (!status) return <Badge variant="neutral">-</Badge>;
    if (status === "Active" || status === "Issued" || status === "Signed") {
      return <Badge variant="success">Aktif</Badge>;
    }
    if (status === "Revoked") {
      return <Badge variant="danger">Dicabut</Badge>;
    }
    return <Badge variant="warning">{status}</Badge>;
  };

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead className="w-auto">Info Siswa</TableHead>
          <TableHead className="w-auto">No. Sertifikat</TableHead>
          <TableHead className="w-auto">Tipe</TableHead>
          <TableHead className="w-auto">Tanggal Terbit</TableHead>
          <TableHead className="text-center w-24">Nilai Akhir</TableHead>
          <TableHead className="w-auto">Predikat</TableHead>
          <TableHead className="w-auto">Status</TableHead>
          <TableHead className="text-right w-28">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {error ? (
          <TableRow>
            <TableCell colSpan={9} className="text-center py-8 text-red-600 text-xs font-medium">
              {"response" in error && (error as AxiosError<ApiErrorResponse>).response?.data?.message
                ? (error as AxiosError<ApiErrorResponse>).response?.data?.message
                : error.message || "Gagal memuat data nilai & sertifikat."}
            </TableCell>
          </TableRow>
        ) : isLoading ? (
          <TableRow>
            <TableCell colSpan={9} className="h-36 text-center">
              <div className="flex flex-col items-center justify-center text-slate-500 space-y-2">
                <Loader2 className="h-6 w-6 animate-spin text-teal-internity" />
                <span className="text-xs">Memuat data nilai & sertifikat...</span>
              </div>
            </TableCell>
          </TableRow>
        ) : certificates.length === 0 ? (
          <TableRow>
            <TableCell colSpan={9} className="py-16 text-center text-slate-500 italic text-sm font-medium">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Award size={28} className="text-slate-500/60" />
                <span>Belum ada nilai atau sertifikat yang diterbitkan.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          certificates.map((cert, idx: number) => {
            const rowNumber = (currentPage - 1) * perPage + idx + 1;
            const placement = cert.internship_placement;
            const student = placement?.student;
            const studentName = student?.user?.full_name || "Siswa PKL";
            const studentNis = student?.student_number || "-";
            const classNameStr = student?.class?.name || "-";
            const majorNameStr = student?.class?.major?.name || "";
            const filePath = cert.file?.file_path;

            return (
              <TableRow key={cert.id}>
                <TableCell className="text-center font-mono font-medium text-slate-500 text-sm">
                  {rowNumber}
                </TableCell>

                <TableCell>
                  <div className="min-w-0 space-y-0.5">
                    <span className="font-bold text-navy-internity block truncate max-w-52 text-sm">
                      {studentName}
                    </span>
                    <span className="text-xs text-slate-500 block font-mono">
                      NIS: {studentNis}
                    </span>
                    {classNameStr && classNameStr !== "-" && (
                      <span className="text-xs text-slate-500 block">
                        Kelas: {classNameStr}
                      </span>
                    )}
                    {majorNameStr && majorNameStr !== "-" && (
                      <span className="text-xs text-slate-500 block font-sans truncate">
                        Jurusan: {majorNameStr}
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell className="font-mono text-sm font-bold text-navy-internity">
                  {cert.certificate_number || "-"}
                </TableCell>

                <TableCell>
                  <Badge variant={cert.type === "Company" ? "info" : "neutral"}>
                    {cert.type === "Company" ? "Industri (DUDI)" : "Sekolah"}
                  </Badge>
                </TableCell>

                <TableCell className="font-mono text-xs text-navy-internity">
                  {formatDate(cert.issue_date || cert.created_at)}
                </TableCell>

                <TableCell className="text-center font-mono font-extrabold text-base text-navy-internity">
                  {cert.final_score !== null && cert.final_score !== undefined
                    ? Number(cert.final_score).toFixed(1)
                    : "-"}
                </TableCell>

                <TableCell>{getPredicateBadge(cert.predicate)}</TableCell>

                <TableCell>{getStatusBadge(cert.status)}</TableCell>

                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => router.push(`/dashboard/student/certificates/${cert.id}`)}
                      title="Lihat Rincian Nilai & Sertifikat"
                    >
                      <Eye size={14} className="text-blue-700" />
                    </Button>

                    {filePath ? (
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => window.open(getStorageUrl(filePath), "_blank")}
                        title="Unduh Dokumen PDF Sertifikat"
                      >
                        <Download size={14} className="text-emerald-500" />
                      </Button>
                    ) : null}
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
