"use client";

import { useEffect, useState, useMemo } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { AuditLog, LoginHistory, QueryParams } from "@/types";
import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import Button from "@/components/ui/Button";
import { ClipboardList, RefreshCw, Server, UserCheck, Activity, History, Shield } from "lucide-react";
import AuditLogDetailModal from "./_components/AuditLogDetailModal";
import LoginHistoryDetailModal from "./_components/LoginHistoryDetailModal";
import AuditLogTable from "./_components/AuditLogTable";
import LoginHistoryTable from "./_components/LoginHistoryTable";
import { usePagination, useDebounce, useModalState } from "@/hooks";
import { useAuditLogsQuery, useLoginHistoriesQuery } from "@/hooks/queries/useAuditLogQueries";
import { DEFAULT_PAGE_SIZE } from "@/constants";

export default function AuditLogsPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const canRead = hasPermission("audit-logs:read");

  // Tab State: "audit" atau "login"
  const [activeTab, setActiveTab] = useState<"audit" | "login">("audit");

  // Pagination Hooks
  const auditPagination = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const loginPagination = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  // Modal States
  const auditModal = useModalState<AuditLog>();
  const loginModal = useModalState<LoginHistory>();

  // Filter States
  const [searchValue, setSearchValue] = useState("");
  const debouncedSearch = useDebounce(searchValue, 400);
  const [filterAction, setFilterAction] = useState("");

  // Sinkronisasi judul header
  useEffect(() => {
    setHeaderTitle("Pemantauan Jejak Sistem");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Reset page to 1 when search or filter action changes
  useEffect(() => {
    auditPagination.goToPage(1);
    loginPagination.goToPage(1);
  }, [debouncedSearch, filterAction]);

  // Query Params
  const auditQueryParams = useMemo(() => {
    const p: QueryParams = {
      page: auditPagination.currentPage,
      per_page: auditPagination.perPage,
    };
    if (debouncedSearch.trim()) {
      const queryTerm = debouncedSearch.trim();
      if (/^\d+$/.test(queryTerm)) {
        p.user_id = queryTerm;
      } else {
        p.table_name = queryTerm;
      }
    }
    if (filterAction) p.action = filterAction;
    return p;
  }, [auditPagination.currentPage, auditPagination.perPage, debouncedSearch, filterAction]);

  const loginQueryParams = useMemo(() => {
    const p: QueryParams = {
      page: loginPagination.currentPage,
      per_page: loginPagination.perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [loginPagination.currentPage, loginPagination.perPage, debouncedSearch]);

  // TanStack React Query Hooks
  const {
    data: auditQueryResult,
    isLoading: isAuditLoading,
    refetch: refetchAudit,
  } = useAuditLogsQuery(auditQueryParams, activeTab === "audit" && canRead);

  const {
    data: loginQueryResult,
    isLoading: isLoginLoading,
    refetch: refetchLogin,
  } = useLoginHistoriesQuery(loginQueryParams, activeTab === "login" && canRead);

  // Synchronize pagination metadata
  useEffect(() => {
    if (auditQueryResult?.meta) {
      auditPagination.setPaginationMeta(auditQueryResult.meta);
    }
  }, [auditQueryResult, auditPagination.setPaginationMeta]);

  useEffect(() => {
    if (loginQueryResult?.meta) {
      loginPagination.setPaginationMeta(loginQueryResult.meta);
    }
  }, [loginQueryResult, loginPagination.setPaginationMeta]);

  const logs = auditQueryResult?.data || [];
  const loginHistories = loginQueryResult?.data || [];

  const formatTimestamp = (dateStr?: string | null) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const isLoading = activeTab === "audit" ? isAuditLoading : isLoginLoading;
  const currentTotal = activeTab === "audit" ? auditPagination.total : loginPagination.total;

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        {/* Header Halaman */}
        <PageHeader
          title="Pemantauan Jejak Sistem"
          subtitle="Pantau log jejak audit peraktivitas serta rekam riwayat sesi login seluruh pengguna aplikasi secara real-time."
          icon={ClipboardList}
        />

        {/* Stat Widgets */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Jejak Log" value={`${currentTotal} Rekaman`} icon={Activity} />
          <StatCard title="Tipe Riwayat" value={activeTab === "audit" ? "Audit Database" : "Sesi Akun"} icon={History} />
          <StatCard title="Proteksi Log" value="Enkripsi Aktif" icon={Shield} />
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-border bg-white rounded-lg p-1.5 shadow-2xs gap-1">
          <Button
            variant={activeTab === "audit" ? "solid" : "ghost"}
            onClick={() => {
              setActiveTab("audit");
              setSearchValue("");
            }}
            className="px-4 py-2 font-bold text-xs md:text-sm rounded-md transition flex items-center gap-2 cursor-pointer"
          >
            <Server size={16} />
            Jejak Audit Database
          </Button>
          <Button
            variant={activeTab === "login" ? "solid" : "ghost"}
            onClick={() => {
              setActiveTab("login");
              setSearchValue("");
            }}
            className="px-4 py-2 font-bold text-xs md:text-sm rounded-md transition flex items-center gap-2 cursor-pointer"
          >
            <UserCheck size={16} />
            Riwayat Login Pengguna
          </Button>
        </div>

        {/* Filter Bar Card */}
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-white border border-border p-4 rounded-lg shadow-2xs">
          <div className="w-full md:flex-1">
            <SearchInput
              placeholder={
                activeTab === "audit"
                  ? "Cari User ID (Angka) atau Nama Tabel..."
                  : "Cari nama, email, username pengguna..."
              }
              value={searchValue}
              onChange={setSearchValue}
            />
          </div>

          {activeTab === "audit" && (
            <div className="w-full md:w-56">
              <Select
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value)}
                options={[
                  { value: "", label: "Semua Aktivitas" },
                  { value: "LOGIN", label: "Login" },
                  { value: "LOGOUT", label: "Logout" },
                  { value: "CREATE", label: "Create (Tambah)" },
                  { value: "UPDATE", label: "Update (Ubah)" },
                  { value: "DELETE", label: "Delete (Hapus)" },
                ]}
              />
            </div>
          )}

          <Button
            variant="outline"
            size="icon"
            onClick={() => (activeTab === "audit" ? refetchAudit() : refetchLogin())}
            title="Refresh Data"
            className="cursor-pointer"
          >
            <RefreshCw size={16} />
          </Button>
        </div>

        {/* Tab 1: Jejak Audit Table */}
        {activeTab === "audit" && (
          <AuditLogTable
            logs={logs}
            auditPagination={{
              current_page: auditPagination.currentPage,
              last_page: auditPagination.lastPage,
              total: auditPagination.total,
              per_page: auditPagination.perPage,
              from: auditPagination.from,
              to: auditPagination.to,
            }}
            isLoading={isLoading}
            setAuditPage={auditPagination.goToPage}
            onPerPageChange={auditPagination.setPerPage}
            formatTimestamp={formatTimestamp}
            setSelectedLog={auditModal.openView}
          />
        )}

        {/* Tab 2: Riwayat Login Table */}
        {activeTab === "login" && (
          <LoginHistoryTable
            loginHistories={loginHistories}
            loginPagination={{
              current_page: loginPagination.currentPage,
              last_page: loginPagination.lastPage,
              total: loginPagination.total,
              per_page: loginPagination.perPage,
              from: loginPagination.from,
              to: loginPagination.to,
            }}
            isLoading={isLoading}
            setLoginPage={loginPagination.goToPage}
            onPerPageChange={loginPagination.setPerPage}
            formatTimestamp={formatTimestamp}
            setSelectedLoginHistory={loginModal.openView}
          />
        )}

        {/* Modal Detail Jejak Audit */}
        <AuditLogDetailModal
          selectedLog={auditModal.selectedData}
          setSelectedLog={(log) => (log ? auditModal.openView(log) : auditModal.closeModal())}
          formatTimestamp={formatTimestamp}
        />

        {/* Modal Detail Riwayat Login */}
        <LoginHistoryDetailModal
          selectedLoginHistory={loginModal.selectedData}
          setSelectedLoginHistory={(history) => (history ? loginModal.openView(history) : loginModal.closeModal())}
          formatTimestamp={formatTimestamp}
        />
      </div>
    </PermissionGate>
  );
}
