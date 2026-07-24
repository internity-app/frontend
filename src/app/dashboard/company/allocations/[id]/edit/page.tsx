"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import Toast from "@/components/ui/Toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { api } from "@/lib/api";
import { ArrowLeft, Save, UserCheck, Calendar, ShieldAlert, MapPin, User, Clock, AlertCircle } from "lucide-react";

export default function EditAllocationPage() {
  const { hasPermission, hasRole, hasRoleType, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const placementId = params?.id ? Number(params.id) : null;
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const isCompanyUser = hasRoleType("company");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : user?.profile?.company_id;

  // Form states
  const [branchId, setBranchId] = useState("");
  const [supervisorId, setSupervisorId] = useState("");
  const [scheduleId, setScheduleId] = useState("");
  
  const [placement, setPlacement] = useState<any>(null);
  const [isDataLoading, setIsDataLoading] = useState(true);

  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {}
  });

  const canRead = hasRole("Super Admin") || hasPermission("mentor-allocations:read");
  const canCreate = hasRole("Super Admin") || hasPermission("mentor-allocations:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("mentor-allocations:update");
  const canDelete = hasRole("Super Admin") || hasPermission("mentor-allocations:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canUpdate) {
      router.push("/dashboard");
    }
  }, [authLoading, canUpdate, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Alokasi Siswa > Edit Alokasi");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Load manual metadata states
  const [companyDetail, setCompanyDetail] = useState<any>(null);
  const [activeAllocationsCount, setActiveAllocationsCount] = useState(0);
  const [branches, setBranches] = useState<any[]>([]);
  const [supervisors, setSupervisors] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [isMetadataLoading, setIsMetadataLoading] = useState(true);

  // Fetch placement details
  useEffect(() => {
    const fetchPlacementDetail = async () => {
      if (!placementId) return;
      try {
        const res = await api.get(`/v1/school/placements/${placementId}`);
        let data = res.data?.data || res.data;

        // Fallback: If student or period is missing from detail response, fetch from listing which has eager loaded relations
        if ((!data?.student || !data?.internship_period) && companyId) {
          try {
            const listRes = await api.get("/v1/school/placements", {
              params: { per_page: 10, company_id: companyId }
            });
            const list = listRes.data?.data || listRes.data || [];
            const found = list.find((item: any) => item.id === placementId);
            if (found) {
              data = { ...data, ...found };
            }
          } catch (listErr) {
            console.error("Gagal memuat list fallback penempatan:", listErr);
          }
        }

        setPlacement(data);
        setBranchId(data.company_branch_id ? data.company_branch_id.toString() : "");
        setSupervisorId(data.company_supervisor_id ? data.company_supervisor_id.toString() : "");
        setScheduleId(data.default_work_schedule_id ? data.default_work_schedule_id.toString() : "");
      } catch (err) {
        console.error("Gagal memuat detail penempatan:", err);
        showToast("Error", "Gagal memuat data penempatan siswa.", "error");
      } finally {
        setIsDataLoading(false);
      }
    };

    if (!authLoading && companyId) {
      fetchPlacementDetail();
    }
  }, [placementId, authLoading, companyId]);

  // Fetch company details, active allocations, branches, and supervisors
  useEffect(() => {
    if (authLoading || !companyId) return;
    let isMounted = true;
    const fetchMetadata = async () => {
      try {
        setIsMetadataLoading(true);
        const [detailRes, activeAllocRes, branchesRes, supervisorsRes] = await Promise.all([
          api.get(`/v1/school/companies/${companyId}`),
          api.get("/v1/company/allocations", { params: { page: 1, status: "Active", company_id: companyId } }),
          api.get("/v1/company/branches", { params: { per_page: 10, company_id: companyId } }),
          api.get("/v1/company/supervisors", { params: { per_page: 10, company_id: companyId } })
        ]);

        if (!isMounted) return;

        setCompanyDetail(detailRes.data?.data || detailRes.data || null);
        setActiveAllocationsCount(activeAllocRes.data?.total || activeAllocRes.data?.data?.length || 0);
        setBranches(branchesRes.data?.data || []);
        setSupervisors(supervisorsRes.data?.data || []);
      } catch (err) {
        console.error("Gagal memuat metadata alokasi:", err);
      } finally {
        if (isMounted) {
          setIsMetadataLoading(false);
        }
      }
    };
    fetchMetadata();
    return () => { isMounted = false; };
  }, [companyId, authLoading]);

  // Fetch schedules for the selected branch
  useEffect(() => {
    if (!branchId) {
      setSchedules([]);
      return;
    }
    let isMounted = true;
    const fetchSchedules = async () => {
      try {
        const res = await api.get("/v1/company/work-schedules", {
          params: { per_page: 10, company_branch_id: Number(branchId) }
        });
        if (isMounted) {
          setSchedules(res.data?.data || res.data || []);
        }
      } catch (err) {
        console.error("Gagal memuat shift kerja cabang:", err);
      }
    };
    fetchSchedules();
    return () => { isMounted = false; };
  }, [branchId]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };



  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!branchId || !supervisorId || !scheduleId) {
      showToast("Validasi Gagal", "Cabang kantor, pembimbing lapangan, dan shift kerja wajib dipilih.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (!companyId || !placementId || !placement) {
      showToast("Error", "Data penempatan tidak valid.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    // Quota capacity validation: moving from Pending -> Active
    const isTransitioningToActive = placement.status !== "Active";
    if (isTransitioningToActive) {
      const activeCount = activeAllocationsCount;
      const quota = companyDetail?.student_quota || 0;

      if (activeCount >= quota) {
        showToast(
          "Kuota Perusahaan Penuh", 
          `Batas maksimal penempatan aktif untuk perusahaan Anda adalah ${quota} siswa (Saat ini aktif: ${activeCount} siswa). Silakan hubungi Hubin sekolah jika ingin meminta peningkatan kapasitas kuota.`,
          "error"
        );
        isSavingRef.current = false;
        setIsSaving(false);
        return;
      }
    }

    try {
      const payload = {
        company_branch_id: Number(branchId),
        company_supervisor_id: Number(supervisorId),
        default_work_schedule_id: Number(scheduleId),
        status: "Active", // Moving student placement to active
        status_reason: "Alokasi penempatan cabang dan pembimbing lapangan selesai dikonfigurasi."
      };

      await api.put(`/v1/company/allocations/${placementId}`, payload);

      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          "alert_message_success", 
          `Siswa '${placement.student?.full_name}' berhasil dialokasikan dan status berpindah ke Aktif PKL.`
        );
      }
      
      router.push(isSchoolManagement ? `/dashboard/company/allocations?company_id=${companyId}` : "/dashboard/company/allocations");
    } catch (err: any) {
                  isSavingRef.current = false;
      setIsSaving(false);
      console.error("Gagal melakukan alokasi siswa:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors
        ? Object.values(validationErrors).flat().join("\n")
        : (err.response?.data?.message || "Terjadi kesalahan saat mengalokasikan siswa.");
      showToast("Gagal Menyimpan", errorText, "error");

      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  if (authLoading || isDataLoading || isMetadataLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  // 1. Guard for Company Users who are not linked to a company
  if (isCompanyUser && !companyId) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4">
        <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-amber-800">Akun Belum Tertaut Perusahaan</h3>
          <p className="text-sm text-amber-700 leading-relaxed">
            Akun Anda tidak terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi pihak Hubin Sekolah untuk mendaftarkan instansi Anda dan menautkan akun Anda ke mitra industri terkait.
          </p>
        </div>
      </div>
    );
  }

  // 2. Guard for School Management users who access without company_id
  if (isSchoolManagement && !companyId) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
        <ShieldAlert size={24} className="text-red-600 shrink-0 mt-0.5" />
        <div className="space-y-1 flex-1">
          <h3 className="text-base font-bold text-red-800">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
          <p className="text-sm text-red-700 leading-relaxed">
            Halaman ini membutuhkan ID Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
          </p>
          <div className="pt-2">
            <button
              onClick={() => router.push("/dashboard/companies")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-red-600 text-white font-bold text-xs hover:bg-red-700 transition cursor-pointer"
            >
              Kembali ke Kelola Perusahaan
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Filter schedules that belong to the selected branch
  const filteredSchedules = schedules.filter((s: any) => s.company_branch_id === Number(branchId));

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={3000}
      />



      {/* Back button */}
      <div>
        <button
          onClick={() => router.push(isSchoolManagement ? `/dashboard/company/allocations?company_id=${companyId}` : "/dashboard/company/allocations")}
          className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-600 hover:text-zinc-950 transition cursor-pointer"
        >
          <ArrowLeft size={16} />
          Kembali ke Daftar Alokasi
        </button>
      </div>

      {/* Student Details Card (Readonly) */}
      <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-6 shadow-sm w-full">
        <div className="flex items-center gap-2 mb-4">
          <User className="text-primary" size={20} />
          <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
            Informasi Penempatan Siswa
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm text-zinc-700">
          <div className="space-y-1">
            <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Nama Siswa</span>
            <span className="text-zinc-900 font-bold text-base block">{placement.student?.full_name || "-"}</span>
          </div>

          <div className="space-y-1">
            <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Nomor Induk Siswa (NIS)</span>
            <span className="text-zinc-800 font-mono block">{placement.student?.student_number || "-"}</span>
          </div>

          <div className="space-y-1">
            <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Periode PKL</span>
            <span className="text-zinc-800 block">{placement.internship_period?.name || "-"}</span>
          </div>

          <div className="space-y-1">
            <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Durasi Rencana Magang</span>
            <span className="text-zinc-800 block items-center gap-1.5">
              <Calendar size={14} className="text-zinc-400" />
              {placement.start_date} s/d {placement.end_date}
            </span>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm w-full">
        <div className="border-b border-zinc-100 pb-3 flex items-center gap-2 mb-6">
          <UserCheck size={18} className="text-zinc-700" />
          <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
            Konfigurasi Cabang, Pembimbing, & Shift
          </h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            
            {/* Branch Selection */}
            <div className="space-y-1.5 w-full">
              <label htmlFor="branchId" className="block text-sm font-semibold uppercase tracking-wider text-zinc-600">
                Pilih Kantor Cabang Penugasan
              </label>
              <select
                id="branchId"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="block w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-3.5 pr-3.5 py-2 text-sm text-zinc-900 outline-none transition focus:border-zinc-500 focus:bg-white"
                required
              >
                <option value="">-- Pilih Kantor Cabang --</option>
                {branches.map((b: any) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            {/* Supervisor Selection */}
            <div className="space-y-1.5 w-full">
              <label htmlFor="supervisorId" className="block text-sm font-semibold uppercase tracking-wider text-zinc-600">
                Pilih Pembimbing Lapangan (Staf Industri)
              </label>
              <select
                id="supervisorId"
                value={supervisorId}
                onChange={(e) => setSupervisorId(e.target.value)}
                className="block w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-3.5 pr-3.5 py-2 text-sm text-zinc-900 outline-none transition focus:border-zinc-500 focus:bg-white"
                required
              >
                <option value="">-- Pilih Pembimbing Lapangan --</option>
                {supervisors.map((s: any) => (
                  <option key={s.id} value={s.id}>{s.full_name} ({s.position || "Staff"})</option>
                ))}
              </select>
            </div>

            {/* Work Schedule Selection */}
            <div className="sm:col-span-2 space-y-1.5 w-full">
              <label htmlFor="scheduleId" className="block text-sm font-semibold uppercase tracking-wider text-zinc-600">
                Pilih Shift / Jadwal Kerja
              </label>
              <select
                id="scheduleId"
                value={scheduleId}
                onChange={(e) => setScheduleId(e.target.value)}
                className="block w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-3.5 pr-3.5 py-2 text-sm text-zinc-900 outline-none transition focus:border-zinc-500 focus:bg-white disabled:opacity-60 disabled:cursor-not-allowed"
                required
                disabled={!branchId}
              >
                <option value="">
                  {!branchId ? "-- Pilih kantor cabang terlebih dahulu --" : "-- Pilih Shift Kerja --"}
                </option>
                {filteredSchedules.map((s: any) => {
                  const checkInTime = s.check_in_start ? s.check_in_start.substring(0, 5) : "";
                  const checkOutTime = s.check_out_end ? s.check_out_end.substring(0, 5) : "";
                  return (
                    <option key={s.id} value={s.id}>
                      {s.name} ({checkInTime} - {checkOutTime})
                    </option>
                  );
                })}
              </select>
            </div>

          </div>

          <div className="border-t border-zinc-200 pt-4 flex items-center justify-between">
            <p className="text-sm text-zinc-400 flex items-center gap-1.5">
              <AlertCircle size={16} className="text-zinc-400" />
              Menyimpan alokasi akan memindahkan status siswa menjadi Aktif PKL.
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(isSchoolManagement ? `/dashboard/company/allocations?company_id=${companyId}` : "/dashboard/company/allocations")}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                className="bg-primary hover:bg-primary-hover text-white flex items-center gap-1.5"
                disabled={isSaving}
                isLoading={isSaving}
              >
                <Save size={14} />
                Simpan Alokasi
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
