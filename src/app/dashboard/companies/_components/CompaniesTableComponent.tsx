"use client";

import React from "react";
import { Company } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, Building2 } from "lucide-react";

interface CompaniesTableComponentProps {
  companies: Company[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (company: Company) => void;
  onDelete: (id: number | string) => void;
  onDetail: (company: Company) => void;
}

export function CompaniesTableComponent({
  companies,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: CompaniesTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Perusahaan</TableHead>
          <TableHead>Kontak / Email</TableHead>
          <TableHead>Alamat / Kota</TableHead>
          <TableHead>Kuota Siswa</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {companies.map((company) => (
          <TableRow key={company.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>{company.name}</span>
              </div>
            </TableCell>
            <TableCell>{company.email || company.phone || "-"}</TableCell>
            <TableCell>{company.city || company.address || "-"}</TableCell>
            <TableCell>
              <Badge variant="neutral">
                {company.student_quota || 0} Kuota
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onDetail(company)}>
                  <Eye className="w-4 h-4 text-slate-500" />
                </Button>
                {canUpdate && (
                  <Button variant="ghost" size="sm" onClick={() => onEdit(company)}>
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </Button>
                )}
                {canDelete && (
                  <Button variant="ghost" size="sm" onClick={() => onDelete(company.id)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
