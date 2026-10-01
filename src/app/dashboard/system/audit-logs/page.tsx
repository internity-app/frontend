"use client";
import dynamic from "next/dynamic";

import { useEffect, useState, useMemo } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { AuditLog, LoginHistory, QueryParams } from "@/types";
import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import FilterContainer from "@/components/ui/FilterContainer";
import { ClipboardList, RefreshCw, Server, UserCheck } from "lucide-react";
const AuditLogDetailModal = dynamic(() => import("./_components/AuditLogDetailModal"), { ssr: false });
const LoginHistoryDetailModal = dynamic(() => import("./_components/LoginHistoryDetailModal"), { ssr: false });
import AuditLogTable from "./_components/AuditLogTable";
import LoginHistoryTable from "./_components/LoginHistoryTable";
import { usePagination, useDebounce, useModalState } from "@/hooks";
import { useAuditLogsQuery, useLoginHistoriesQuery } from "@/hooks/queries/system/auditLogsQueries";
import { DEFAULT_PAGE_SIZE } from "@/constants";

export default function AuditLogsPage() {
  const { hasPermission } = useAuthStore();
  const canRead = hasPermission("audit-logs:read");

  const [activeTab, setActiveTab] = useState<"audit" | "login">("audit");

  const auditPagination = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const loginPagination = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const auditModal = useModalState<AuditLog>();
  const loginModal = useModalState<LoginHistory>();

  const [searchValue, setSearchValue] = useState("");
  const debouncedSearch = useDebounce(searchValue, 400);
  const [filterAction, setFilterAction] = useState("");

  useEffect(() => {
    auditPagination.goToPage(1);
    loginPagination.goToPage(1);
  }, [debouncedSearch, filterAction, auditPagination, loginPagination]);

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

  useEffect(() => {
    if (auditQueryResult?.meta) {
      auditPagination.setPaginationMeta(auditQueryResult.meta);
    }
  }, [auditQueryResult, auditPagination]);

  useEffect(() => {
    if (loginQueryResult?.meta) {
      loginPagination.setPaginationMeta(loginQueryResult.meta);
    }
  }, [loginQueryResult, loginPagination]);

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

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <PageHeader
          title="Pemantauan Jejak Sistem"
          subtitle="Pantau log jejak audit peraktivitas serta rekam riwayat sesi login seluruh pengguna aplikasi secara real-time."
          icon={ClipboardList}
        />

        {/* Tab Navigation */}
        <div className="flex flex-row gap-2 mb-4 bg-white border border-slate-200 p-3 rounded-lg shadow-2xs items-center">
          <Button
            variant={activeTab === "audit" ? "gradient" : "ghost"}
            onClick={() => {
              setActiveTab("audit");
              setSearchValue("");
              setFilterAction("");
            }}
            size="md"
            className="flex items-center gap-2 whitespace-nowrap"
          >
            <Server size={16} />
            Jejak Audit Database
          </Button>
          <Button
            variant={activeTab === "login" ? "gradient" : "ghost"}
            onClick={() => {
              setActiveTab("login");
              setSearchValue("");
              setFilterAction("");
            }}
            size="md"
            className="flex items-center gap-2 whitespace-nowrap"
          >
            <UserCheck size={16} />
            Riwayat Login Pengguna
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => (activeTab === "audit" ? refetchAudit() : refetchLogin())}
            title="Refresh Data"
            className="cursor-pointer shrink-0 ml-auto hidden sm:inline-flex"
          >
            <RefreshCw size={16} />
          </Button>
        </div>

        <FilterContainer
          hasActiveFilters={Boolean(searchValue || filterAction)}
          onReset={() => {
            setSearchValue("");
            setFilterAction("");
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div className={activeTab === "audit" ? "" : "sm:col-span-2"}>
              <SearchInput
                placeholder={
                  activeTab === "audit"
                    ? "Cari User ID (Angka) atau Nama Tabel..."
                    : "Cari nama, email, username..."
                }
                value={searchValue}
                onChange={setSearchValue}
              />
            </div>
            {activeTab === "audit" && (
              <div>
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
          </div>
        </FilterContainer>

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

        <AuditLogDetailModal
          logId={auditModal.selectedData?.id || null}
          selectedLog={auditModal.selectedData}
          setSelectedLog={(log) => (log ? auditModal.openView(log) : auditModal.closeModal())}
          formatTimestamp={formatTimestamp}
        />

        <LoginHistoryDetailModal
          historyId={loginModal.selectedData?.id || null}
          selectedLoginHistory={loginModal.selectedData}
          setSelectedLoginHistory={(history) => (history ? loginModal.openView(history) : loginModal.closeModal())}
          formatTimestamp={formatTimestamp}
        />
      </div>
    </PermissionGate>
  );
}
