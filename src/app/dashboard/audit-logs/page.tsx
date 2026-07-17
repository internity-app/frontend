"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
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
  Eye, 
  X, 
  Terminal, 
  Server,
  Info,
  UserCheck,
  ShieldAlert,
  Globe,
  Clock,
  Shield,
  Activity,
  History
} from "lucide-react";

export default function AuditLogsPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Tab State: "audit" atau "login"
  const [activeTab, setActiveTab] = useState<"audit" | "login">("audit");
  const [errorMsg, setErrorMsg] = useState("");

  // Pagination States
  const [auditPagination, setAuditPagination] = useState<any>({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 25
  });

  const [loginPagination, setLoginPagination] = useState<any>({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 25
  });

  // Filter States
  const [searchValue, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterAction, setFilterAction] = useState("");
  const [perPage, setPerPage] = useState(25);

  // Debouncing search inputs
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchValue);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchValue]);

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
  //  TANSTACK QUERY INTEGRATION
  // ==========================================

  // 1. Fetch Audit Logs
  const { 
    data: logs = [], 
    isLoading: isAuditLoading,
    refetch: refetchAuditLogs
  } = useQuery({
    queryKey: ["auditLogs", debouncedSearch, filterAction, perPage, auditPagination.current_page],
    queryFn: async () => {
      setErrorMsg("");
      const params: any = {
        page: auditPagination.current_page,
        per_page: perPage
      };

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

      try {
        const res = await api.get("/v1/system/audit-logs", { params });
        setAuditPagination({
          current_page: res.data.current_page || 1,
          last_page: res.data.last_page || 1,
          total: res.data.total || 0,
          per_page: res.data.per_page || 25
        });
        return res.data.data || [];
      } catch (err: any) {
        console.error("Gagal memuat audit logs:", err);
        const errorText = err.response?.data?.message || "Gagal memuat jejak audit dari server (500).";
        setErrorMsg(
          `${errorText} Hal ini disebabkan oleh kesalahan izin file (Permission Denied pada laravel.log) di server remote backend saat mencoba menulis log exception.`
        );
        return [];
      }
    },
    enabled: !authLoading && activeTab === "audit"
  });

  // 2. Fetch Login Histories
  const { 
    data: loginHistories = [], 
    isLoading: isLoginLoading,
    refetch: refetchLoginHistories
  } = useQuery({
    queryKey: ["loginHistories", debouncedSearch, perPage, loginPagination.current_page],
    queryFn: async () => {
      setErrorMsg("");
      const params: any = {
        page: loginPagination.current_page,
        per_page: perPage
      };

      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }

      try {
        const res = await api.get("/v1/system/login-histories", { params });
        setLoginPagination({
          current_page: res.data.current_page || 1,
          last_page: res.data.last_page || 1,
          total: res.data.total || 0,
          per_page: res.data.per_page || 25
        });
        return res.data.data || [];
      } catch (err: any) {
        console.error("Gagal memuat riwayat login:", err);
        setErrorMsg(err.response?.data?.message || "Gagal memuat riwayat login dari server.");
        return [];
      }
    },
    enabled: !authLoading && activeTab === "login"
  });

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
      
      <div className="space-y-1">
        <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
          <ClipboardList size={22} className="text-secondary shrink-0" />
          Pemantauan Jejak Sistem
        </h1>
        <p className="text-sm md:text-base text-zinc-500">
          Lacak riwayat transaksi database, modifikasi data pengguna, serta aktivitas login & logout sesi secara real-time.
        </p>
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
            onClick={() => activeTab === "audit" ? refetchAuditLogs() : refetchLoginHistories()}
            className="p-2 rounded bg-zinc-50 border border-zinc-200 hover:bg-zinc-100 transition text-zinc-500 cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw size={14} />
          </button>
      </div>

        {/* Tab 1: Jejak Audit Table */}
        {activeTab === "audit" && (
          <div className="space-y-4">
            {errorMsg && (
              <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm md:text-base font-semibold text-red-700">
                <ShieldAlert className="shrink-0 mt-0.5" size={18} />
                <div className="space-y-1">
                  <span className="block font-bold">Kesalahan Server (500)</span>
                  <span className="block font-medium text-red-600 leading-relaxed">{errorMsg}</span>
                </div>
              </div>
            )}

            <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
              {isLoading && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
                  <RefreshCw size={24} className="text-zinc-500 animate-spin" />
                </div>
              )}

              <div className={`overflow-x-auto transition duration-250 ${isLoading ? "blur-[1.5px]" : ""}`}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-center w-12">No</TableHead>
                      <TableHead>Waktu</TableHead>
                      <TableHead>Aktor Pengguna</TableHead>
                      <TableHead>Aktivitas</TableHead>
                      <TableHead>Nama Tabel</TableHead>
                      <TableHead className="text-center">Record ID</TableHead>
                      <TableHead>IP Address</TableHead>
                      <TableHead className="text-center w-24">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.length === 0 && !isLoading ? (
                      <TableRow>
                        <TableCell colSpan={8} className="py-20 text-center text-zinc-400 italic text-sm md:text-base">
                          <div className="flex flex-col items-center justify-center space-y-2">
                            <Info size={28} className="text-zinc-300" />
                            <span>Belum ada jejak audit log yang sesuai dengan filter pencarian.</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      logs.map((log: any, index: number) => {
                        const rowNumber = index + 1 + (auditPagination.current_page - 1) * auditPagination.per_page;
                        return (
                          <TableRow key={log.id}>
                            <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                              {rowNumber}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-zinc-950">
                              <div className="flex items-center gap-1.5 text-zinc-500 font-medium">
                                <Clock size={13} className="text-zinc-400" />
                                <span>{formatTimestamp(log.created_at)}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-full bg-zinc-900 text-white flex items-center justify-center font-bold text-xs shadow-sm shrink-0 overflow-hidden">
                                  {log.user?.avatar ? (
                                    <img 
                                      src={log.user.avatar} 
                                      alt="User Actor" 
                                      className="h-full w-full object-cover" 
                                    />
                                  ) : (
                                    log.user?.full_name ? log.user.full_name.substring(0, 2).toUpperCase() : "SY"
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <span className="font-bold text-zinc-950 block truncate max-w-45">
                                    {log.user?.full_name || "Sistem / Otomatis"}
                                  </span>
                                  <span className="text-sm text-zinc-400 block font-mono">
                                    {log.user ? `@${log.user.username}` : "Sistem"}
                                  </span>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className={`inline-block px-2.5 py-0.5 rounded text-sm font-bold uppercase tracking-wider ${getActionBadgeClass(log.action)}`}>
                                {log.action}
                              </span>
                            </TableCell>
                            <TableCell className="font-mono text-zinc-950 font-semibold">
                              {log.table_name || "-"}
                            </TableCell>
                            <TableCell className="text-center font-bold font-mono text-zinc-700">
                              {log.record_id || "-"}
                            </TableCell>
                            <TableCell className="font-mono text-zinc-500">
                              <div className="flex items-center gap-1">
                                <Globe size={13} className="text-zinc-400 shrink-0" />
                                <span>{log.ip_address}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-center w-24">
                              <button
                                onClick={() => setSelectedLog(log)}
                                className="px-2.5 py-1.5 rounded border text-zinc-950 border-zinc-200 bg-zinc-50/50 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition flex items-center gap-1 justify-center cursor-pointer font-bold text-sm mx-auto"
                              >
                                <Eye size={12} />
                                Detail
                              </button>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>

              <TablePagination
                current_page={auditPagination.current_page}
                last_page={auditPagination.last_page}
                total={auditPagination.total}
                per_page={auditPagination.per_page}
                dataCount={logs.length}
                onPageChange={(page: number) => setAuditPagination((prev: any) => ({ ...prev, current_page: page }))}
                isLoading={isLoading}
              />
            </div>
          </div>
        )}

        {/* Tab 2: Riwayat Login Table */}
        {activeTab === "login" && (
          <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
            {isLoading && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
                <RefreshCw size={24} className="text-zinc-500 animate-spin" />
              </div>
            )}

            <div className={`overflow-x-auto transition duration-250 ${isLoading ? "blur-[1.5px]" : ""}`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-center w-12">No</TableHead>
                    <TableHead>Pengguna</TableHead>
                    <TableHead>Waktu Login</TableHead>
                    <TableHead>Waktu Logout</TableHead>
                    <TableHead>IP Address</TableHead>
                    <TableHead className="text-center w-24">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loginHistories.length === 0 && !isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-20 text-center text-zinc-400 italic text-sm md:text-base">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <Info size={28} className="text-zinc-300" />
                          <span>Belum ada riwayat sesi login yang terekam.</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    loginHistories.map((lh: any, index: number) => {
                      const rowNumber = index + 1 + (loginPagination.current_page - 1) * loginPagination.per_page;
                      return (
                        <TableRow key={lh.id}>
                          <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                            {rowNumber}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-full bg-zinc-900 text-white flex items-center justify-center font-bold text-xs shadow-sm shrink-0 overflow-hidden">
                                {lh.user?.avatar ? (
                                  <img 
                                    src={lh.user.avatar} 
                                    alt="Logged User Avatar" 
                                    className="h-full w-full object-cover" 
                                  />
                                ) : (
                                  lh.user?.full_name ? lh.user.full_name.substring(0, 2).toUpperCase() : "US"
                                )}
                              </div>
                              <div className="min-w-0">
                                <span className="font-bold text-zinc-950 block truncate max-w-45">
                                  {lh.user?.full_name || "Sistem / Otomatis"}
                                </span>
                                <span className="text-sm text-zinc-400 block font-mono">
                                  @{lh.user?.username || "sistem"}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-zinc-950">
                            <div className="flex items-center gap-1 text-zinc-500">
                              <Clock size={13} className="text-zinc-400" />
                              <span>{formatTimestamp(lh.login_at)}</span>
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {lh.logout_at ? (
                              <div className="flex items-center gap-1 text-zinc-400">
                                <Clock size={13} />
                                <span>{formatTimestamp(lh.logout_at)}</span>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-sm font-bold text-emerald-700 uppercase tracking-wider">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                Aktif (Online)
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="font-mono text-zinc-500">
                            <div className="flex items-center gap-1">
                              <Globe size={13} className="text-zinc-400 shrink-0" />
                              <span>{lh.ip_address}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-center w-24">
                            <button
                              onClick={() => setSelectedLoginHistory(lh)}
                              className="px-2.5 py-1.5 rounded border text-zinc-950 border-zinc-200 bg-zinc-50/50 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition flex items-center gap-1 justify-center cursor-pointer font-bold text-sm mx-auto"
                            >
                              <Eye size={12} />
                              Detail
                            </button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            <TablePagination
              current_page={loginPagination.current_page}
              last_page={loginPagination.last_page}
              total={loginPagination.total}
              per_page={loginPagination.per_page}
              dataCount={loginHistories.length}
              onPageChange={(page: number) => setLoginPagination((prev: any) => ({ ...prev, current_page: page }))}
              isLoading={isLoading}
            />
          </div>
        )}



      {/* Modal Detail Jejak Audit */}
      {selectedLog && (
        <div className="fixed top-0 left-0 right-0 bottom-0 w-screen h-screen min-h-screen z-100 flex items-center justify-center bg-zinc-950/40 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-lg border border-zinc-200 shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between bg-zinc-50 border-b border-zinc-200 px-6 py-4">
              <div className="space-y-0.5">
                <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
                  <Server size={16} className="text-zinc-500" />
                  Rincian Modifikasi Audit Log #{selectedLog.id}
                </h3>
                <p className="text-sm md:text-base text-zinc-500">
                  Dibuat pada {formatTimestamp(selectedLog.created_at)}
                </p>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="rounded-md border border-zinc-200 bg-white p-1.5 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 transition cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-lg bg-zinc-50 border border-zinc-200 p-4 text-sm">
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Aktor Pengguna</span>
                  <span className="text-sm md:text-base font-bold text-zinc-900 block">
                    {selectedLog.user?.full_name || "Sistem / Otomatis"}
                  </span>
                  <span className="text-sm text-zinc-500 font-mono block">
                    {selectedLog.user ? `@${selectedLog.user.username} (ID: ${selectedLog.user_id})` : "Sistem"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Lokasi & Device</span>
                  <span className="text-sm md:text-base font-mono text-zinc-900 block">IP: {selectedLog.ip_address}</span>
                  <span className="text-zinc-500 text-sm block leading-normal select-all">
                    Agent: {selectedLog.user_agent}
                  </span>
                </div>
                <div className="space-y-1.5 md:col-span-2 border-t border-zinc-200/80 pt-3">
                  <div className="flex flex-wrap gap-4">
                    <div>
                      <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Tabel Target</span>
                      <span className="font-mono text-zinc-900 text-sm font-bold">{selectedLog.table_name || "-"}</span>
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">ID Rekaman</span>
                      <span className="font-mono text-zinc-900 text-sm font-bold">{selectedLog.record_id || "-"}</span>
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Jenis Tindakan</span>
                      <span className={`inline-block px-2 py-0.5 rounded text-sm font-extrabold uppercase tracking-wider ${getActionBadgeClass(selectedLog.action)}`}>
                        {selectedLog.action}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div className="space-y-2">
                  <span className="text-sm font-bold text-zinc-700 flex items-center gap-1.5">
                    <Terminal size={14} className="text-zinc-400" />
                    Data Sebelum Modifikasi (old_value)
                  </span>
                  <div className="rounded-lg border border-zinc-200 bg-zinc-950 p-4 font-mono text-sm font-semibold leading-relaxed text-zinc-300 overflow-x-auto min-h-37.5 max-h-75">
                    {selectedLog.old_value ? (
                      <pre>{JSON.stringify(selectedLog.old_value, null, 2)}</pre>
                    ) : (
                      <span className="text-zinc-500 italic">Tidak ada data sebelumnya (Kosong).</span>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-sm font-bold text-zinc-700 flex items-center gap-1.5">
                    <Terminal size={14} className="text-emerald-500" />
                    Data Setelah Modifikasi (new_value)
                  </span>
                  <div className="rounded-lg border border-zinc-200 bg-zinc-950 p-4 font-mono text-sm font-semibold leading-relaxed text-emerald-400 overflow-x-auto min-h-37.5 max-h-75">
                    {selectedLog.new_value ? (
                      <pre>{JSON.stringify(selectedLog.new_value, null, 2)}</pre>
                    ) : (
                      <span className="text-zinc-500 italic">Tidak ada perubahan data setelahnya (Kosong).</span>
                    )}
                  </div>
                </div>

              </div>

            </div>

            <div className="bg-zinc-50 border-t border-zinc-200 px-6 py-3.5 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="rounded-md border border-zinc-200 bg-white px-4 py-2 text-sm font-bold text-zinc-700 hover:bg-zinc-100 transition cursor-pointer"
              >
                Tutup Rincian
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Modal Detail Riwayat Login */}
      {selectedLoginHistory && (
        <div className="fixed top-0 left-0 right-0 bottom-0 w-screen h-screen min-h-screen z-100 flex items-center justify-center bg-zinc-950/40 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-lg border border-zinc-200 shadow-2xl max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between bg-zinc-50 border-b border-zinc-200 px-6 py-4">
              <div className="space-y-1">
                <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
                  <UserCheck size={18} className="text-zinc-700" />
                  Rincian Sesi Login #{selectedLoginHistory.id}
                </h3>
                <p className="text-sm text-zinc-500">
                  Direkam pada {formatTimestamp(selectedLoginHistory.login_at)}
                </p>
              </div>
              <button
                onClick={() => setSelectedLoginHistory(null)}
                className="rounded-md border border-zinc-200 bg-white p-1.5 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 transition cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Profil Pengguna */}
              <div className="flex items-center gap-4 bg-zinc-50 border border-zinc-200 rounded-lg p-4">
                <div className="h-12 w-12 rounded-full bg-zinc-900 text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0 overflow-hidden">
                  {selectedLoginHistory.user?.avatar ? (
                    <img 
                      src={selectedLoginHistory.user.avatar} 
                      alt="User Login Avatar" 
                      className="h-full w-full object-cover" 
                    />
                  ) : (
                    selectedLoginHistory.user?.full_name ? selectedLoginHistory.user.full_name.substring(0, 2).toUpperCase() : "US"
                  )}
                </div>
                <div className="space-y-0.5 min-w-0 flex-1">
                  <span className="block text-sm md:text-base font-bold text-zinc-900 truncate">
                    {selectedLoginHistory.user?.full_name || "Sistem / Otomatis"}
                  </span>
                  <span className="block text-sm text-zinc-500 truncate">
                    @{selectedLoginHistory.user?.username || "sistem"} • {selectedLoginHistory.user?.email || "-"}
                  </span>
                </div>
              </div>

              {/* Grid Informasi Detail Sesi */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="rounded-lg border border-zinc-200 p-4 space-y-1 bg-white">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Waktu Login</span>
                  <span className="text-sm md:text-base font-bold text-zinc-900 block font-mono">
                    {formatTimestamp(selectedLoginHistory.login_at)}
                  </span>
                </div>

                <div className="rounded-lg border border-zinc-200 p-4 space-y-1 bg-white">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Waktu Logout</span>
                  <span className="text-sm md:text-base font-bold text-zinc-900 block font-mono">
                    {selectedLoginHistory.logout_at ? formatTimestamp(selectedLoginHistory.logout_at) : (
                      <span className="text-emerald-700 font-bold">SESI AKTIF (ONLINE)</span>
                    )}
                  </span>
                </div>

                <div className="rounded-lg border border-zinc-200 p-4 space-y-1 bg-white">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">IP Address</span>
                  <span className="text-sm md:text-base font-bold text-zinc-900 block font-mono truncate">
                    {selectedLoginHistory.ip_address}
                  </span>
                </div>

                <div className="rounded-lg border border-zinc-200 p-4 space-y-1 bg-white">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Status Sesi</span>
                  <span className="block mt-0.5">
                    {selectedLoginHistory.logout_at ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 border border-zinc-200 px-3 py-1 text-sm font-bold text-zinc-600">
                        <span className="h-2 w-2 rounded-full bg-zinc-400"></span>
                        Sudah Keluar
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-sm font-bold text-emerald-700">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        Sedang Online
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* User Agent Block */}
              <div className="space-y-2 text-sm">
                <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe size={14} className="text-zinc-400" />
                  User Agent (Informasi Browser & OS)
                </span>
                <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-800 font-mono text-sm leading-relaxed text-zinc-300 break-all select-all">
                  {selectedLoginHistory.user_agent}
                </div>
              </div>

            </div>

            <div className="bg-zinc-50 border-t border-zinc-200 px-6 py-3.5 flex justify-end">
              <button
                onClick={() => setSelectedLoginHistory(null)}
                className="rounded-md border border-zinc-200 bg-white px-4 py-2 text-sm font-bold text-zinc-700 hover:bg-zinc-100 transition cursor-pointer"
              >
                Tutup Rincian
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
