"use client";

import React from "react";
import { Certificate } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, Eye, CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react";

interface SchoolCertificatesTableComponentProps {
  certificates: Certificate[];
  isLoading: boolean;
  canDelete?: boolean;
  onDelete?: (id: number) => void;
  onDetail: (cert: Certificate) => void;
  onSign?: (id: number) => void;
  isSignPending?: boolean;
}

export function SchoolCertificatesTableComponent({
  certificates,
  isLoading,
  canDelete = false,
  onDelete,
  onDetail,
  onSign,
  isSignPending = false,
}: SchoolCertificatesTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>SISWA & NIS</TableHead>
          <TableHead>NOMOR & TANGGAL SERTIFIKAT</TableHead>
          <TableHead>NILAI & PREDIKAT</TableHead>
          <TableHead>STATUS SERTIFIKAT</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
              Memuat daftar sertifikat sekolah...
            </TableCell>
          </TableRow>
        ) : certificates.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
              Belum ada sertifikat sekolah yang diterbitkan.
            </TableCell>
          </TableRow>
        ) : (
          certificates.map((cert: Certificate) => {
            const student = cert.internship_placement?.student;
            const studentName = student?.user?.full_name ?? "Siswa PKL";
            const studentNis = student?.student_number ?? "-";
            const isSigned = cert.status === "Active" || cert.status === "Signed" || Boolean(cert.signature_path || cert.signed_at);

            return (
              <TableRow
                key={cert.id}
                onClick={() => onDetail(cert)}
                className="hover:bg-zinc-50/80 transition-all duration-200 cursor-pointer"
              >
                <TableCell className="font-bold text-zinc-900">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-blue-50 text-blue-600 shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <span>{studentName}</span>
                      <span className="block text-xs font-mono font-normal text-zinc-500">
                        NIS: {studentNis}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-zinc-700">
                  <p className="font-mono font-bold text-zinc-900">{cert.certificate_number || "Draf Belum Terbit"}</p>
                  <p className="text-xs text-zinc-500">
                    {cert.issue_date || (cert.created_at ? new Date(cert.created_at).toLocaleDateString("id-ID") : "-")}
                  </p>
                </TableCell>
                <TableCell className="text-xs">
                  <p className="font-bold text-zinc-900">
                    {cert.final_score ? Number(cert.final_score).toFixed(2) : "-"} / 100
                  </p>
                  <span className="text-xs text-zinc-500">{cert.predicate || "-"}</span>
                </TableCell>
                <TableCell className="text-xs">
                  {isSigned ? (
                    <Badge variant="success" className="inline-flex items-center gap-1">
                      <CheckCircle2 size={12} /> Valid & TTD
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
                        variant="solid"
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
                      <Eye size={14} className="text-blue" />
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
