"use client";

import React from "react";
import { AxiosError } from "axios";
import { ApiErrorResponse } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import { Mail, Send, Clock, CheckCircle2, XCircle } from "lucide-react";
import { CompanyInvitation } from "@/services/company/companyInvitationsService";
import Badge from "@/components/ui/Badge";

interface CompanyInvitationsTableProps {
  invitations: CompanyInvitation[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  currentPage: number;
  perPage: number;
  onResend: (invitation: CompanyInvitation) => void;
  isResendingId: number | null;
}

export function CompanyInvitationsTableComponent({
  invitations,
  isLoading,
  error,
  currentPage,
  perPage,
  onResend,
  isResendingId
}: CompanyInvitationsTableProps) {
  
  if (error) {
    return (
      <div className="flex h-48 flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50 p-6 text-center shadow-sm">
        <XCircle className="mb-2 h-10 w-10 text-red-500" />
        <h3 className="mb-1 text-base font-bold text-red-800">Gagal Memuat Data Undangan</h3>
        <p className="text-sm text-red-600">
          {error.response?.data?.message || "Terjadi kesalahan saat memuat daftar undangan perusahaan."}
        </p>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="warning" className="flex items-center gap-1"><Clock size={12} /> Menunggu</Badge>;
      case "accepted":
        return <Badge variant="success" className="flex items-center gap-1"><CheckCircle2 size={12} /> Diterima</Badge>;
      case "expired":
        return <Badge variant="danger" className="flex items-center gap-1"><XCircle size={12} /> Kedaluwarsa</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "-";
    return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(dateString));
  };

  return (
    <div className="rounded-md border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="w-16 text-center font-bold text-navy-internity">No</TableHead>
              <TableHead className="font-bold text-navy-internity min-w-50">Email Tujuan</TableHead>
              <TableHead className="font-bold text-navy-internity">Status</TableHead>
              <TableHead className="font-bold text-navy-internity">Tanggal Dikirim</TableHead>
              <TableHead className="font-bold text-navy-internity">Kedaluwarsa Pada</TableHead>
              <TableHead className="text-center font-bold text-navy-internity w-30">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i} className="animate-pulse">
                  <TableCell><div className="h-4 w-6 mx-auto bg-slate-200 rounded"></div></TableCell>
                  <TableCell><div className="h-4 w-48 bg-slate-200 rounded"></div></TableCell>
                  <TableCell><div className="h-6 w-20 bg-slate-200 rounded-full"></div></TableCell>
                  <TableCell><div className="h-4 w-32 bg-slate-200 rounded"></div></TableCell>
                  <TableCell><div className="h-4 w-32 bg-slate-200 rounded"></div></TableCell>
                  <TableCell><div className="h-8 w-8 mx-auto bg-slate-200 rounded-md"></div></TableCell>
                </TableRow>
              ))
            ) : invitations.length > 0 ? (
              invitations.map((inv, index) => {
                const rowIndex = (currentPage - 1) * perPage + index + 1;
                return (
                  <TableRow key={inv.id} className="hover:bg-slate-50/50 transition-colors">
                    <TableCell className="text-center text-slate-500 font-medium">{rowIndex}</TableCell>
                    <TableCell className="font-medium text-navy-internity">
                      <div className="flex items-center gap-2">
                        <Mail size={16} className="text-slate-400" />
                        {inv.email}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(inv.status)}</TableCell>
                    <TableCell className="text-slate-600 text-sm">{formatDate(inv.created_at)}</TableCell>
                    <TableCell className="text-slate-600 text-sm">{formatDate(inv.expired_at)}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-2">
                        {inv.status !== "accepted" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            title="Kirim Ulang Undangan"
                            onClick={() => onResend(inv)}
                            isLoading={isResendingId === inv.id}
                            disabled={isResendingId !== null}
                            className="text-teal-internity hover:text-white hover:bg-teal-internity hover:border-teal-internity"
                          >
                            <Send size={14} />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-48 text-center text-slate-500">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Mail size={32} className="text-slate-300" />
                    <p>Belum ada data undangan perusahaan.</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}


