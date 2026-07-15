"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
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
  Info
} from "lucide-react";

export default function AuditLogsPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState<any>({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 25
  });

  const [searchValue, setSearchValue] = useState("");
  const [filterAction, setFilterAction] = useState("");
  const [perPage, setPerPage] = useState(25);

  const [selectedLog, setSelectedLog] = useState<any>(null);

  // Cek otorisasi perizinan halaman
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasPermission("SYS002-R") || hasRole("Super Admin") || hasRole("Kepala Sekolah");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sinkronisasi judul header
  useEffect(() => {
    setHeaderTitle("Jejak Audit & Aktivitas");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Ambil data audit logs dari backend
  const fetchAuditLogs = async (page = 1) => {
    try {
      setIsLoading(true);
      const params: any = {
        page,
        per_page: perPage
      };

      if (searchValue.trim()) {
        const queryTerm = searchValue.trim();
        // Jika input hanya berisi angka, filter sebagai user_id. Jika teks, filter sebagai table_name
        if (/^\d+$/.test(queryTerm)) {
          params.user_id = queryTerm;
        } else {
          params.table_name = queryTerm;
        }
      }

      if (filterAction) {
        params.action = filterAction;
      }

      const res = await api.get("/admin/audit-logs", { params });
      setLogs(res.data.data);
      setPagination({
        current_page: res.data.current_page,
        last_page: res.data.last_page,
        total: res.data.total,
        per_page: res.data.per_page
      });
    } catch (err) {
      console.error("Gagal memuat audit logs:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      fetchAuditLogs(1);
    }
  }, [searchValue, filterAction, perPage, authLoading]);

  const getActionBadgeClass = (action: string) => {
    const act = action.toLowerCase();
    if (act === "login" || act === "create") {
      return "bg-emerald-50 text-emerald-700 border border-emerald-250";
    }
    if (act === "logout" || act === "delete") {
      return "bg-rose-50 text-rose-700 border border-rose-250";
    }
    return "bg-amber-50 text-amber-700 border border-amber-250";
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
          <ClipboardList size={22} className="text-zinc-500" />
          Pemantauan Jejak Audit (Audit Logs)
        </h1>
        <p className="text-sm md:text-base text-zinc-500">
          Lacak riwayat transaksi database, modifikasi data pengguna, serta aktivitas login & logout sistem secara real-time.
        </p>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          
          <div className="relative flex-1 min-w-[240px]">
            <input
              type="text"
              placeholder="Cari berdasarkan User ID (Angka) atau Nama Tabel..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
            />
            <Search className="absolute left-3 top-2.5 text-zinc-400" size={14} />
          </div>

          <select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs md:text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer"
          >
            <option value="">Semua Aktivitas</option>
            <option value="LOGIN">Login</option>
            <option value="LOGOUT">Logout</option>
            <option value="CREATE">Create (Tambah)</option>
            <option value="UPDATE">Update (Ubah)</option>
            <option value="DELETE">Delete (Hapus)</option>
          </select>

          <select
            value={perPage}
            onChange={(e) => setPerPage(parseInt(e.target.value))}
            className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs md:text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer"
          >
            <option value={10}>10 per halaman</option>
            <option value={25}>25 per halaman</option>
            <option value={50}>50 per halaman</option>
          </select>

          <button
            onClick={() => fetchAuditLogs(pagination.current_page)}
            className="p-2 rounded bg-zinc-50 border border-zinc-200 hover:bg-zinc-100 transition text-zinc-500 cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw size={14} />
          </button>
        </div>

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
                  <TableHead>Pengguna</TableHead>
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
                    <TableCell colSpan={8} className="py-20 text-center text-zinc-400 italic">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <Info size={28} className="text-zinc-300" />
                        <span>Belum ada jejak audit log yang sesuai dengan filter pencarian.</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((log, index) => {
                    const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;
                    return (
                      <TableRow key={log.id}>
                        <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                          {rowNumber}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-zinc-950">
                          {formatTimestamp(log.created_at)}
                        </TableCell>
                        <TableCell>
                          <div>
                            <span className="font-semibold text-zinc-950 block">
                              {log.user?.full_name || "Sistem / Otomatis"}
                            </span>
                            <span className="text-[10px] text-zinc-400 block font-mono">
                              {log.user ? `@${log.user.username} (ID: ${log.user_id})` : "Sistem"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${getActionBadgeClass(log.action)}`}>
                            {log.action}
                          </span>
                        </TableCell>
                        <TableCell className="font-mono text-[10px] md:text-[11px] text-zinc-950">
                          {log.table_name || "-"}
                        </TableCell>
                        <TableCell className="text-center font-bold font-mono text-zinc-700">
                          {log.record_id || "-"}
                        </TableCell>
                        <TableCell className="font-mono text-zinc-950">
                          {log.ip_address}
                        </TableCell>
                        <TableCell className="text-center w-24">
                          <button
                            onClick={() => setSelectedLog(log)}
                            className="px-2.5 py-1.5 rounded border text-zinc-950 border-zinc-200 bg-white hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition flex items-center gap-1.5 justify-center cursor-pointer font-bold text-[10px] mx-auto">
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
            current_page={pagination.current_page}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page}
            dataCount={logs.length}
            onPageChange={fetchAuditLogs}
            isLoading={isLoading}
          />
        </div>

      </div>

      {selectedLog && (
        <div className="fixed top-0 left-0 right-0 bottom-0 w-screen h-screen min-h-screen z-[100] flex items-center justify-center bg-zinc-950/40 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-lg border border-zinc-200 shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between bg-zinc-50 border-b border-zinc-200 px-6 py-4">
              <div className="space-y-0.5">
                <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
                  <Server size={16} className="text-zinc-500" />
                  Rincian Modifikasi Audit Log #{selectedLog.id}
                </h3>
                <p className="text-[10px] md:text-xs text-zinc-500">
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
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-lg bg-zinc-50 border border-zinc-200 p-4 text-xs md:text-sm">
                <div className="space-y-1.5">
                  <span className="text-[10px] md:text-xs font-bold text-zinc-400 uppercase tracking-wider block">Aktor Pengguna</span>
                  <span className="text-xs md:text-sm font-bold text-zinc-900 block">
                    {selectedLog.user?.full_name || "Sistem / Otomatis"}
                  </span>
                  <span className="text-[11px] md:text-xs text-zinc-500 font-mono block">
                    {selectedLog.user ? `@${selectedLog.user.username} (ID: ${selectedLog.user_id})` : "Sistem"}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <span className="text-[10px] md:text-xs font-bold text-zinc-400 uppercase tracking-wider block">Lokasi & Device</span>
                  <span className="text-xs md:text-sm font-mono text-zinc-900 block">IP: {selectedLog.ip_address}</span>
                  <span className="text-zinc-500 text-[10px] md:text-xs block leading-normal select-all">
                    Agent: {selectedLog.user_agent}
                  </span>
                </div>
                <div className="space-y-1.5 md:col-span-2 border-t border-zinc-200/80 pt-3">
                  <div className="flex gap-4">
                    <div>
                      <span className="text-[10px] md:text-xs font-bold text-zinc-400 uppercase tracking-wider block">Tabel Target</span>
                      <span className="font-mono text-zinc-900 text-xs md:text-sm font-bold">{selectedLog.table_name || "-"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] md:text-xs font-bold text-zinc-400 uppercase tracking-wider block">ID Rekaman</span>
                      <span className="font-mono text-zinc-900 text-xs md:text-sm font-bold">{selectedLog.record_id || "-"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] md:text-xs font-bold text-zinc-400 uppercase tracking-wider block">Jenis Tindakan</span>
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] md:text-xs font-extrabold uppercase tracking-wider ${getActionBadgeClass(selectedLog.action)}`}>
                        {selectedLog.action}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div className="space-y-2">
                  <span className="text-xs md:text-sm font-bold text-zinc-700 flex items-center gap-1.5">
                    <Terminal size={14} className="text-zinc-400" />
                    Data Sebelum Modifikasi (old_value)
                  </span>
                  <div className="rounded-lg border border-zinc-200 bg-zinc-950 p-4 font-mono text-[11px] md:text-xs font-semibold leading-relaxed text-zinc-300 overflow-x-auto min-h-[150px] max-h-[300px]">
                    {selectedLog.old_value ? (
                      <pre>{JSON.stringify(selectedLog.old_value, null, 2)}</pre>
                    ) : (
                      <span className="text-zinc-500 italic">Tidak ada data sebelumnya (Kosong).</span>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs md:text-sm font-bold text-zinc-700 flex items-center gap-1.5">
                    <Terminal size={14} className="text-emerald-500" />
                    Data Setelah Modifikasi (new_value)
                  </span>
                  <div className="rounded-lg border border-zinc-200 bg-zinc-950 p-4 font-mono text-[11px] md:text-xs font-semibold leading-relaxed text-emerald-400 overflow-x-auto min-h-[150px] max-h-[300px]">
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
                className="rounded-md border border-zinc-200 bg-white px-4 py-2 text-xs md:text-sm font-bold text-zinc-700 hover:bg-zinc-100 transition cursor-pointer"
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
