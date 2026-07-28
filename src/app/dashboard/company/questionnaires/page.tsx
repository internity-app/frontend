"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { questionnaireService, companyService } from "@/services";

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { toast } from "@/lib/toast";

import { Plus, FileText, Building2, HelpCircle, CheckCircle2, RefreshCw, Eye, Edit2, Trash2, Info } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { CompanyQuestionnaire, Company, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination } from "@/hooks";

export default function CompanyQuestionnairesPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const isSuperAdmin = useMemo(() => hasRole("Super Admin"), [hasRole]);
  const canRead = isSuperAdmin || hasPermission("company-questionnaires:read");
  const canCreate = isSuperAdmin || hasPermission("company-questionnaires:create");
  const canUpdate = isSuperAdmin || hasPermission("company-questionnaires:update");
  const canDelete = isSuperAdmin || hasPermission("company-questionnaires:delete");

  useEffect(() => {
    setHeaderTitle("Kuesioner Perusahaan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        toast.success(msg);
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, [showAlert]);

  // Filters & State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();
  const [search, setSearch] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [selectedCompanyLabel, setSelectedCompanyLabel] = useState<string>("");

  const [questionnairesRes, setQuestionnairesRes] = useState<{ data: CompanyQuestionnaire[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE }
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchCompanyOptions = useCallback(async (query: string) => {
    const res = await companyService.getCompanies({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({
      value: String(c.id),
      label: c.name
    }));
  }, []);

  const fetchQuestionnaires = async () => {
    if (authLoading) return;
    try {
      setIsLoading(true);

      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) params.search = search.trim();
      if (selectedCompanyId) params.company_id = selectedCompanyId;

      const res = await questionnaireService.getQuestionnaires(params);
      const resData = res.data as unknown as Record<string, unknown>;
      const rawMeta = (resData?.meta || resData?.pagination || {}) as Record<string, unknown>;
      const fetchedData = (resData?.data || res.data || []) as CompanyQuestionnaire[];

      setQuestionnairesRes({
        data: fetchedData,
        pagination: {
          current_page: Number(rawMeta.current_page || page),
          last_page: Number(rawMeta.last_page || 1),
          total: Number(rawMeta.total ?? fetchedData.length),
          per_page: Number(rawMeta.per_page || perPage),
        }
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestionnaires();
  }, [page, perPage, search, selectedCompanyId, authLoading]);

  const questionnairesList = questionnairesRes?.data || [];
  const pagination = questionnairesRes?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE };

  const totalQuestionnairesCount = pagination.total || questionnairesList.length;
  const totalQuestionsCount = questionnairesList.reduce((acc: number, q: CompanyQuestionnaire) => acc + (q.questions?.length || 0), 0);

  const isDeletingRef = useRef(false);

  const handleDelete = (questionnaire: CompanyQuestionnaire) => {
    showAlert({
      title: "Konfirmasi Hapus",
      message: `Apakah Anda yakin ingin menghapus kuesioner '${questionnaire.title}'?`,
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;

        try {
          await questionnaireService.deleteQuestionnaire(questionnaire.id);
          toast.success("Kuesioner perusahaan berhasil dihapus.");
          fetchQuestionnaires();
        } catch (err: unknown) {
          console.error(err);
          const axiosErr = err as { response?: { data?: { message?: string } } };
          toast.error(axiosErr.response?.data?.message || "Gagal menghapus kuesioner.");
        } finally {
          isDeletingRef.current = false;
          closeAlert();
        }
      }
    });
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type={alertConfig.variant === "danger" ? "error" : "info"}
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
          showCancel={alertConfig.showCancel}
        />

        <PageHeader
          title="Kuesioner Perusahaan (DUDI)"
          subtitle="Kelola survei & instrumen umpan balik dari pihak mitra industri terkait pelaksanaan PKL siswa."
          icon={FileText}
          action={
            canCreate ? (
              <Button
                variant="solid"
                onClick={() => router.push("/dashboard/company/questionnaires/create")}
                className="flex items-center gap-2 shadow-sm"
              >
                <Plus size={16} />
                Buat Kuesioner
              </Button>
            ) : null
          }
        />

        {/* Metrik Statistik StatCard */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Instrumen Kuesioner"
            value={totalQuestionnairesCount}
            icon={FileText}
          />
          <StatCard title="Total Butir Pertanyaan" value={totalQuestionsCount} icon={HelpCircle} />
          <StatCard title="Kuesioner Aktif" value={questionnairesList.filter((q: CompanyQuestionnaire) => q.is_active).length} icon={CheckCircle2} />
        </div>

        {/* Card Filter & Search */}
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <SearchInput
              placeholder="Cari judul kuesioner..."
              value={search}
              onChange={(val) => { setSearch(val); setPage(1); }}
            />

            <div>
              <AsyncSelect
                placeholder="-- Semua Perusahaan Mitra --"
                value={selectedCompanyId}
                initialLabel={selectedCompanyLabel}
                onChange={(val, opt) => {
                  setSelectedCompanyId(val);
                  setSelectedCompanyLabel(opt?.label || "");
                  setPage(1);
                }}
                fetchOptions={fetchCompanyOptions}
              />
            </div>
          </div>
        </div>

        {/* Tabel Data Kuesioner */}
        <div className="rounded-lg border border-zinc-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto relative">
            {isLoading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50">
                <RefreshCw size={20} className="animate-spin text-zinc-400" />
              </div>
            )}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10 text-center">No</TableHead>
                  <TableHead>Judul Kuesioner</TableHead>
                  <TableHead>Perusahaan Mitra</TableHead>
                  <TableHead className="text-center">Butir Soal</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right w-28">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {questionnairesList.length === 0 && !isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-2 text-zinc-400">
                        <Info size={24} />
                        <span className="text-sm italic">Belum ada kuesioner yang dibuat.</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  questionnairesList.map((q: CompanyQuestionnaire, idx: number) => (
                    <TableRow key={q.id}>
                      <TableCell className="text-center text-zinc-400 font-mono">{idx + 1 + (pagination.current_page - 1) * pagination.per_page}</TableCell>
                      <TableCell className="font-bold text-zinc-900">{q.title}</TableCell>
                      <TableCell className="text-zinc-700">{(q as unknown as Record<string, unknown>).company_name as string || "-"}</TableCell>
                      <TableCell className="text-center">{q.questions?.length || 0}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={q.is_active ? "success" : "neutral"}>{q.is_active ? "Aktif" : "Nonaktif"}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end items-center gap-1">
                          <button onClick={() => router.push(`/dashboard/company/questionnaires/${q.id}`)} className="p-1.5 rounded hover:bg-zinc-100" title="Lihat">
                            <Eye size={14} className="text-zinc-500" />
                          </button>
                          {canUpdate && (
                            <button onClick={() => router.push(`/dashboard/company/questionnaires/${q.id}/edit`)} className="p-1.5 rounded hover:bg-zinc-100" title="Edit">
                              <Edit2 size={14} className="text-zinc-600" />
                            </button>
                          )}
                          {canDelete && (
                            <button onClick={() => handleDelete(q)} className="p-1.5 rounded hover:bg-zinc-100" title="Hapus">
                              <Trash2 size={14} className="text-red-500" />
                            </button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <TablePagination
            current_page={pagination.current_page}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page}
            dataCount={questionnairesList.length}
            onPageChange={setPage}
          />
        </div>
      </div>
    </PermissionGate>
  );
}