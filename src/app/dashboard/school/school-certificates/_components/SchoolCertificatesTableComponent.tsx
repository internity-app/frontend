"use client";

import React from "react";
import { SchoolCertificate, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, Eye, CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface SchoolCertificatesTableComponentProps {
  certificates: SchoolCertificate[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  onDetail: (cert: SchoolCertificate) => void;
  onSign?: (id: number) => void;
  isSignPending?: boolean;
}

export function SchoolCertificatesTableComponent({
  certificates,
  isLoading,
  error = null,
  onDetail,
  onSign,
  isSignPending = false,
}: SchoolCertificatesTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">SISWA & NIS</TableHead>
          <TableHead className="w-auto">NOMOR & TANGGAL SERTIFIKAT</TableHead>
          <TableHead className="w-auto">NILAI & PREDIKAT</TableHead>
          <TableHead className="w-auto">STATUS SERTIFIKAT</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-slate-500 text-xs">
              Memuat daftar sertifikat sekolah...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : certificates.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-slate-500 text-xs">
              Belum ada sertifikat sekolah yang diterbitkan.
            </TableCell>
          </TableRow>
        ) : (
          certificates.map((cert: SchoolCertificate) => {
            const placement = cert.internship_placement;
            const student = placement?.student;
            const studentName = student?.user?.full_name || "Siswa PKL";
            const studentNis = student?.student_number || "-";
            const classNameStr = student?.class?.name;
            const majorNameStr = student?.class?.major?.name;
            const isSigned = cert.status === "Active" || cert.status === "Signed" || cert.status === "Issued";

            return (
              <TableRow
                key={cert.id}
                onClick={() => onDetail(cert)}
                className="hover:bg-slate-50 transition-all duration-200 cursor-pointer"
              >
                <TableCell className="font-bold text-navy-internity">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-blue-700/10 text-blue-700 shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <span>{studentName}</span>
                      <span className="block text-xs font-mono font-normal text-slate-500">
                        NIS: {studentNis}
                      </span>
                      {classNameStr && classNameStr !== "-" && (
                        <span className="block text-xs font-normal text-slate-500">
                          Kelas: {classNameStr}
                        </span>
                      )}
                      {majorNameStr && majorNameStr !== "-" && (
                        <span className="block text-xs font-normal text-slate-500">
                          Jurusan: {majorNameStr}
                        </span>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-navy-internity">
                  <p className="font-mono font-bold text-navy-internity">{cert.certificate_number || "Draf Belum Terbit"}</p>
                  <p className="text-xs text-slate-500">{formatDate(cert.issue_date || cert.created_at)}</p>
                </TableCell>
                <TableCell className="text-xs">
                  <p className="font-bold text-navy-internity">
                    {cert.final_score !== null && cert.final_score !== undefined
                      ? `${Number(cert.final_score).toFixed(1)} / 100`
                      : "-"}
                  </p>
                  <span className="text-xs text-slate-500">{cert.predicate || "-"}</span>
                </TableCell>
                <TableCell className="text-xs">
                  {isSigned ? (
                    <Badge variant="success" className="inline-flex items-center gap-1">
                      <CheckCircle2 size={12} /> Diverifikasi
                    </Badge>
                  ) : (
                    <Badge variant="warning" className="inline-flex items-center gap-1">
                      <AlertCircle size={12} /> Draf (Belum TTD)
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-xs">
                  <div className="flex justify-end gap-1.5">
                    {!isSigned && onSign && (
                      <Button
                        variant="teal-internity"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSign(cert.id);
                        }}
                        disabled={isSignPending}
                        isLoading={isSignPending}
                        className="flex items-center gap-1.5 cursor-pointer"
                      >
                        <ShieldCheck size={14} /> TTD
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDetail(cert);
                      }}
                      className="flex items-center gap-1.5 cursor-pointer"
                      title="Detail"
                    >
                      <Eye size={14} className="text-blue-700" />
                    </Button>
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
