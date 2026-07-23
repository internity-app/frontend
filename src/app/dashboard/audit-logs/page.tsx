"use client";

import React, { useEffect, useState } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell, 
  TablePagination 
} from "@/components/ui/Table";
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

export default function AuditLogsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Tab State: "audit" atau "login"
  const [activeTab, setActiveTab] = useState<"audit" | "login">("audit");
  const [errorMsg, setErrorMsg] = useState("");

  // Pagination States
  const [auditPage, setAuditPage] = useState(1);
  const [loginPage, setLoginPage] = useState(1);

  // Filter States
  const [searchValue, setSearchValue] = useState("");
  const debouncedSearch = useDebounce(searchValue, 400);
  const [filterAction, setFilterAction] = useState("");
  const [perPage, setPerPage] = useState(10);

  // Detail Modal States
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [selectedLoginHistory, setSelectedLoginHistory] = useState<any>(null);

  // Cek otorisasi perizinan halaman
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("audit-logs:read");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sinkronisasi judul header
  useEffect(() => {
    setHeaderTitle("Pemantauan Jejak Sistem");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [auditQueryResult, setAuditQueryResult] = useState<any>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: perPage }
  });
  const [isAuditLoading, setIsAuditLoading] = useState(true);

  const [loginQueryResult, setLoginQueryResult] = useState<any>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: perPage }
  });
  const [isLoginLoading, setIsLoginLoading] = useState(true);

  // 1. Fetch Audit Logs
  const fetchAuditLogs = async () => {
    if (authLoading || activeTab !== "audit") return;
    try {
      setIsAuditLoading(true);
      setErrorMsg("");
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
      const res = await api.get("/v1/system/audit-logs", { params });
      setAuditQueryResult({
        data: res.data.data || [],
        pagination: {
          current_page: res.data.current_page || 1,
          last_page: res.data.last_page || 1,
          total: res.data.total || 0,
          per_page: res.data.per_page || perPage
        }
      });
    } catch (err: any) {
      console.error(err);
      const errorText = err.response?.data?.message || "Gagal memuat jejak audit dari server (500).";
      setErrorMsg(
        `${errorText} Hal ini disebabkan oleh kesalahan izin file (Permission Denied pada laravel.log) di server remote backend saat mencoba menulis log exception.`
      );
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
      setErrorMsg("");
      const params: Record<string, unknown> = { page: loginPage, per_page: perPage };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      const res = await api.get("/v1/system/login-histories", { params });
      setLoginQueryResult({
        data: res.data.data || [],
        pagination: {
          current_page: res.data.current_page || 1,
          last_page: res.data.last_page || 1,
          total: res.data.total || 0,
          per_page: res.data.per_page || perPage
        }
      });
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || "Gagal memuat riwayat login dari server.");
    } finally {
      setIsLoginLoading(false);
    }
  };

  useEffect(() => {
    fetchLoginHistories();
  }, [loginPage, perPage, debouncedSearch, activeTab, authLoading]);

  const logs = auditQueryResult?.data || [];
  const auditPagination = auditQueryResult?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: perPage };

  const loginHistories = loginQueryResult?.data || [];
  const loginPagination = loginQueryResult?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: perPage };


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

  const formatTimestamp = (dateStr: string) => {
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

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <ClipboardList size={24} className="text-zinc-500 shrink-0" />
            Pemantauan Jejak Sistem
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Lacak riwayat transaksi database, modifikasi data pengguna, serta aktivitas login & logout sesi secara real-time.
          </p>
        </div>
      </div>

      {/* Stat Widgets */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 border-l-4 border-l-primary bg-white p-4 flex items-center gap-4 shadow-sm transition duration-200 hover:shadow-md">
          <div className="rounded-lg bg-secondary/10 border border-secondary/20 p-3 text-secondary">
            <Activity size={24} />
          </div>
          <div>
            <span className="block text-zinc-500 text-[10px] font-bold uppercase tracking-wider">Total Jejak Log</span>
            <span className="block text-xl md:text-2xl font-extrabold text-zinc-950">
              {activeTab === "audit" ? auditPagination.total : loginPagination.total} Rekaman
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 border-l-4 border-l-primary bg-white p-4 flex items-center gap-4 shadow-sm transition duration-200 hover:shadow-md">
          <div className="rounded-lg bg-secondary/10 border border-secondary/20 p-3 text-secondary">
            <History size={24} />
          </div>
          <div>
            <span className="block text-zinc-500 text-[10px] font-bold uppercase tracking-wider">Tipe Riwayat</span>
            <span className="block text-xl md:text-2xl font-extrabold text-zinc-950">
              {activeTab === "audit" ? "Audit Database" : "Sesi Akun"}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 border-l-4 border-l-primary bg-white p-4 flex items-center gap-4 shadow-sm transition duration-200 hover:shadow-md">
          <div className="rounded-lg bg-secondary/10 border border-secondary/20 p-3 text-secondary">
            <Shield size={24} />
          </div>
          <div>
            <span className="block text-zinc-500 text-[10px] font-bold uppercase tracking-wider">Proteksi Log</span>
            <span className="block text-xl md:text-2xl font-extrabold text-zinc-950">Enkripsi Aktif</span>
          </div>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex border-b border-zinc-200 bg-white rounded-lg p-1.5 shadow-sm gap-1">
        <button
          onClick={() => {
            setActiveTab("audit");
            setSearchValue("");
            setErrorMsg("");
          }}
          className={`px-4 py-2 font-bold text-sm md:text-base rounded-md transition flex items-center gap-2 cursor-pointer ${
            activeTab === "audit"
              ? "bg-zinc-900 text-white shadow-sm"
              : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
          }`}
        >
          <Server size={16} />
          Jejak Audit Database
        </button>
        <button
          onClick={() => {
            setActiveTab("login");
            setSearchValue("");
            setErrorMsg("");
          }}
          className={`px-4 py-2 font-bold text-sm md:text-base rounded-md transition flex items-center gap-2 cursor-pointer ${
            activeTab === "login"
              ? "bg-zinc-900 text-white shadow-sm"
              : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
          }`}
        >
          <UserCheck size={16} />
          Riwayat Login Pengguna
        </button>
      </div>

      {/* Filter Bar Card */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
          
          <div className="relative flex-1 min-w-60">
            <input
              type="text"
              placeholder={
                activeTab === "audit"
                  ? "Cari User ID (Angka) atau Nama Tabel..."
                  : "Cari nama, email, username pengguna..."
              }
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 py-2 text-sm text-zinc-950 outline-none focus:border-zinc-500 transition"
            />
            <Search className="absolute left-3 top-2.5 text-zinc-400" size={14} />
          </div>

          {activeTab === "audit" && (
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer"
            >
              <option value="">Semua Aktivitas</option>
              <option value="LOGIN">Login</option>
              <option value="LOGOUT">Logout</option>
              <option value="CREATE">Create (Tambah)</option>
              <option value="UPDATE">Update (Ubah)</option>
              <option value="DELETE">Delete (Hapus)</option>
            </select>
          )}

          <select
            value={perPage}
            onChange={(e) => setPerPage(parseInt(e.target.value))}
            className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer"
          >
            <option value={10}>10 per halaman</option>
            <option value={25}>25 per halaman</option>
            <option value={50}>50 per halaman</option>
          </select>

          <button
            onClick={() => activeTab === "audit" ? fetchAuditLogs() : fetchLoginHistories()}
            className="p-2 rounded bg-zinc-50 border border-zinc-200 hover:bg-zinc-100 transition text-zinc-500 cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw size={14} />
          </button>
      </div>

        {/* Tab 1: Jejak Audit Table */}
        {activeTab === "audit" && (
          <AuditLogTable
            logs={logs}
            auditPagination={auditPagination}
            isLoading={isLoading}
            errorMsg={errorMsg}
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
  );
}
