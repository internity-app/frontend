"use client";

import React, { useEffect, useState } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { AuditLogsTableComponent } from "./_components/AuditLogsTableComponent";
import { systemService } from "@/services";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { AuditLog, LoginHistory, PaginatedMeta } from "@/types";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell, 
  TablePagination 
} from "@/components/ui/Table";
import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import Button from "@/components/ui/Button";
import { 
  ClipboardList, 
  Search, 
  RefreshCw, 
  Server,
  UserCheck,
  Activity,
  History,
  Shield
} from "lucide-react";
import AuditLogDetailModal from "./_components/AuditLogDetailModal";
import LoginHistoryDetailModal from "./_components/LoginHistoryDetailModal";
import AuditLogTable from "./_components/AuditLogTable";
import LoginHistoryTable from "./_components/LoginHistoryTable";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState } from "@/hooks";

export default function AuditLogsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const canRead = hasRole("Super Admin") || hasPermission("audit-logs:read");

  // Tab State: "audit" atau "login"
  const [activeTab, setActiveTab] = useState<"audit" | "login">("audit");

  // Pagination States using custom usePagination hook
  const { currentPage: auditPage, perPage, setPerPage, goToPage: setAuditPage, setPaginationMeta: setAuditPaginationMeta } = usePagination();
  const { currentPage: loginPage, goToPage: setLoginPage, setPaginationMeta: setLoginPaginationMeta } = usePagination();

  // Modal States using custom useModalState hook
  const { isOpen: isAuditModalOpen, selectedData: selectedLog, setSelectedData: setSelectedLog, openView: openAuditModal, closeModal: closeAuditModal } = useModalState<AuditLog>();
  const { isOpen: isLoginModalOpen, selectedData: selectedLoginHistory, setSelectedData: setSelectedLoginHistory, openView: openLoginModal, closeModal: closeLoginModal } = useModalState<LoginHistory>();

  // Filter States
  const [searchValue, setSearchValue] = useState("");
  const debouncedSearch = useDebounce(searchValue, 400);
  const [filterAction, setFilterAction] = useState("");

  // Sinkronisasi judul header
  useEffect(() => {
    setHeaderTitle("Pemantauan Jejak Sistem");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [auditQueryResult, setAuditQueryResult] = useState<{ data: AuditLog[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: perPage, from: 0, to: 0 }
  });
  const [isAuditLoading, setIsAuditLoading] = useState(true);

  const [loginQueryResult, setLoginQueryResult] = useState<{ data: LoginHistory[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: perPage, from: 0, to: 0 }
  });
  const [isLoginLoading, setIsLoginLoading] = useState(true);

  // 1. Fetch Audit Logs
  const fetchAuditLogs = async () => {
    if (authLoading || activeTab !== "audit") return;
    try {
      setIsAuditLoading(true);
      const params: Record<string, unknown> = { page: auditPage, per_page: perPage };
      if (debouncedSearch.trim()) {
        const queryTerm = debouncedSearch.trim();
        if (/^\d+$/.test(queryTerm)) {
          params.user_id = queryTerm;
        } else {
          params.table_name = queryTerm;
        }
      }
      if (filterAction) {
        params.action = filterAction;
      }
      const res = await systemService.getAuditLogs(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: auditPage, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setAuditQueryResult({ data: fetchedData, pagination: meta });
    } catch (err) {
      console.error(err);
    } finally {
      setIsAuditLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, [auditPage, perPage, debouncedSearch, filterAction, activeTab, authLoading]);

  // 2. Fetch Login Histories
  const fetchLoginHistories = async () => {
    if (authLoading || activeTab !== "login") return;
    try {
      setIsLoginLoading(true);
      const params: Record<string, unknown> = { page: loginPage, per_page: perPage };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      const res = await api.get("/v1/system/login-histories", { params });
      setLoginQueryResult({
        data: res.data.data || [],
        pagination: {
          current_page: res.data.meta?.current_page || res.data.current_page || 1,
          last_page: res.data.meta?.last_page || res.data.last_page || 1,
          total: res.data.meta?.total || res.data.total || 0,
          per_page: res.data.meta?.per_page || res.data.per_page || perPage,
          from: res.data.meta?.from || 0,
          to: res.data.meta?.to || 0
        }
      });
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsLoginLoading(false);
    }
  };

  useEffect(() => {
    fetchLoginHistories();
  }, [loginPage, perPage, debouncedSearch, activeTab, authLoading]);

  const logs = auditQueryResult?.data || [];
  const auditPagination = auditQueryResult?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: perPage, from: 0, to: 0 };

  const loginHistories = loginQueryResult?.data || [];
  const loginPagination = loginQueryResult?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: perPage, from: 0, to: 0 };


  const getActionBadgeClass = (action: string) => {
    const act = action.toLowerCase();
    if (act === "create" || act === "login") {
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    }
    if (act === "delete" || act === "logout") {
      return "bg-red-50 text-red-700 border border-red-200";
    }
    if (act === "update") {
      return "bg-amber-50 text-amber-700 border border-amber-200";
    }
    return "bg-zinc-100 text-zinc-700 border border-zinc-200";
  };

  const formatTimestamp = (dateStr?: string | null) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  };

  const isLoading = activeTab === "audit" ? isAuditLoading : isLoginLoading;

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Halaman */}
      <PageHeader
        title="Pemantauan Jejak Sistem"
        subtitle="Pantau log jejak audit peraktivitas serta rekam riwayat sesi login seluruh pengguna aplikasi secara real-time."
        icon={ClipboardList}
      />

      {/* Stat Widgets */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Total Jejak Log" value={`${activeTab === "audit" ? auditPagination.total : loginPagination.total} Rekaman`} icon={Activity} />
        <StatCard title="Tipe Riwayat" value={activeTab === "audit" ? "Audit Database" : "Sesi Akun"} icon={History} />
        <StatCard title="Proteksi Log" value="Enkripsi Aktif" icon={Shield} />
      </div>

      {/* Tab Switcher */}
      <div className="flex border-b border-zinc-200 bg-white rounded-lg p-1.5 shadow-sm gap-1">
        <Button
          variant={activeTab === "audit" ? "solid" : "ghost"}
          onClick={() => {
            setActiveTab("audit");
            setSearchValue("");
          }}
          className="px-4 py-2 font-bold text-sm md:text-base rounded-md transition flex items-center gap-2"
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
          className="px-4 py-2 font-bold text-sm md:text-base rounded-md transition flex items-center gap-2"
        >
          <UserCheck size={16} />
          Riwayat Login Pengguna
        </Button>
      </div>

      {/* Filter Bar Card */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
        <div className="flex-1 min-w-60">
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
          <Select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            options={[
              { value: "", label: "Semua Aktivitas" },
              { value: "LOGIN", label: "Login" },
              { value: "LOGOUT", label: "Logout" },
              { value: "CREATE", label: "Create (Tambah)" },
              { value: "UPDATE", label: "Update (Ubah)" },
              { value: "DELETE", label: "Delete (Hapus)" }
            ]}
          />
        )}

        <Select
          value={perPage.toString()}
          onChange={(e) => setPerPage(parseInt(e.target.value))}
          options={[
            { value: "10", label: "10 per halaman" },
            { value: "25", label: "25 per halaman" },
            { value: "50", label: "50 per halaman" }
          ]}
        />

          <Button
            variant="outline"
            size="icon"
            onClick={() => activeTab === "audit" ? fetchAuditLogs() : fetchLoginHistories()}
            title="Refresh Data"
          >
            <RefreshCw size={16} />
          </Button>
      </div>

        {/* Tab 1: Jejak Audit Table */}
        {activeTab === "audit" && (
          <AuditLogTable
            logs={logs}
            auditPagination={auditPagination}
            isLoading={isLoading}
            setAuditPage={setAuditPage}
            formatTimestamp={formatTimestamp}
            getActionBadgeClass={getActionBadgeClass}
            setSelectedLog={setSelectedLog}
          />
        )}

        {/* Tab 2: Riwayat Login Table */}
        {activeTab === "login" && (
          <LoginHistoryTable
            loginHistories={loginHistories}
            loginPagination={loginPagination}
            isLoading={isLoading}
            setLoginPage={setLoginPage}
            formatTimestamp={formatTimestamp}
            setSelectedLoginHistory={setSelectedLoginHistory}
          />
        )}



      {/* Modal Detail Jejak Audit */}
      <AuditLogDetailModal
        selectedLog={selectedLog}
        setSelectedLog={setSelectedLog}
        formatTimestamp={formatTimestamp}
        getActionBadgeClass={getActionBadgeClass}
      />

      {/* Modal Detail Riwayat Login */}
      <LoginHistoryDetailModal
        selectedLoginHistory={selectedLoginHistory}
        setSelectedLoginHistory={setSelectedLoginHistory}
        formatTimestamp={formatTimestamp}
      />

    </div>
    </PermissionGate>
  );
}
