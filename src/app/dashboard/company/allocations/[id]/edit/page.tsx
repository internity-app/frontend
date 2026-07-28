"use client";

import React, { useEffect, useState, useRef } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { placementService, companyService } from "@/services";
import { Save, UserCheck, Calendar, ShieldAlert, MapPin, User, Clock, AlertCircle } from "lucide-react";
import { Company, CompanyBranch, InternshipPlacement, WorkSchedule, User as UserType, Role } from "@/types";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export default function EditAllocationPage() {
  const { hasPermission, hasRole, hasRoleType, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const placementId = params?.id ? Number(params.id) : null;
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : user?.profile?.company_id;

  // Form states
  const [branchId, setBranchId] = useState("");
  const [supervisorId, setSupervisorId] = useState("");
  const [scheduleId, setScheduleId] = useState("");
  
  const [placement, setPlacement] = useState<InternshipPlacement | null>(null);
  const [isDataLoading, setIsDataLoading] = useState(true);


  const canRead = hasRole("Super Admin") || hasPermission("mentor-allocations:read");
  const canCreate = hasRole("Super Admin") || hasPermission("mentor-allocations:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("mentor-allocations:update");
  const canDelete = hasRole("Super Admin") || hasPermission("mentor-allocations:delete");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Alokasi Siswa > Edit Alokasi");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Load manual metadata states
  const [companyDetail, setCompanyDetail] = useState<Company | null>(null);
  const [activeAllocationsCount, setActiveAllocationsCount] = useState(0);
  const [branches, setBranches] = useState<CompanyBranch[]>([]);
  const [supervisors, setSupervisors] = useState<UserType[]>([]);
  const [schedules, setSchedules] = useState<WorkSchedule[]>([]);
  const [isMetadataLoading, setIsMetadataLoading] = useState(true);

  // Fetch placement details
  useEffect(() => {
    const fetchPlacementDetail = async () => {
      if (!placementId) return;
      try {
        const res = await placementService.getPlacementById(placementId);
        let data = res.data?.data || res.data;

        // Fallback: If student or period is missing from detail response, fetch from listing which has eager loaded relations
        if ((!data?.student || !data?.internship_period) && companyId) {
          try {
            const listRes = await placementService.getPlacements({
              params: { per_page: 10, company_id: companyId }
            });
            const list = listRes.data?.data || listRes.data || [];
            const found = list.find((item: InternshipPlacement) => item.id === placementId);
            if (found) {
              data = { ...data, ...found };
            }
          } catch (listErr) {
            console.error("Gagal memuat list fallback penempatan:", listErr);
          }
        }

        setPlacement(data);

        // The current API may return either foreign keys or nested relations.
        // Support both shapes until the PlacementResource exposes all allocation IDs.
        const resolvedBranchId = data.company_branch_id ?? data.company_branch?.id;
        const resolvedSupervisorId = data.company_supervisor_id ?? data.company_supervisor?.id;
        const resolvedScheduleId = (data as Record<string, any>).default_work_schedule_id ?? (data as Record<string, any>).default_work_schedule?.id;

        setBranchId(resolvedBranchId ? String(resolvedBranchId) : "");
        setSupervisorId(resolvedSupervisorId ? String(resolvedSupervisorId) : "");
        setScheduleId(resolvedScheduleId ? String(resolvedScheduleId) : "");
      } catch (err: unknown) {
        console.error(err);
        toast.error(getErrorMessage(err));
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
          companyService.getSchoolCompanyById(companyId as string | number),
          placementService.getAllocations({ page: 1, status: "Active", company_id: companyId }),
          companyService.getBranches({ company_id: companyId }),
          companyService.getSupervisors({ company_id: companyId })
        ]);

        if (!isMounted) return;

        setCompanyDetail(detailRes.data?.data || null);
        setActiveAllocationsCount(activeAllocRes.data?.meta?.total || activeAllocRes.data?.data?.length || 0);
        setBranches(branchesRes.data?.data || []);
        setSupervisors(supervisorsRes.data?.data || []);
      } catch (err: unknown) {
        console.error(err);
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
        const res = await companyService.getWorkSchedules({
          per_page: 10, company_branch_id: Number(branchId)
        });
        if (isMounted) {
          setSchedules(res.data?.data || res.data || []);
        }
      } catch (err: unknown) {
        console.error(err);
      }
    };
    fetchSchedules();
    return () => { isMounted = false; };
  }, [branchId]);




  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!branchId || !supervisorId || !scheduleId) {
      toast.error("Cabang kantor, pembimbing lapangan, dan shift kerja wajib dipilih.");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (!companyId || !placementId || !placement) {
      toast.error("Data penempatan tidak valid.");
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
        toast.error(`Batas maksimal penempatan aktif untuk perusahaan Anda adalah ${quota} siswa (Saat ini aktif: ${activeCount} siswa). Silakan hubungi Hubin sekolah jika ingin meminta peningkatan kapasitas kuota.`);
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

      await placementService.updateAllocation(placementId, payload);

      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          "alert_message_success", 
          `Siswa '${placement.student?.full_name}' berhasil dialokasikan dan status berpindah ke Aktif PKL.`
        );
      }
      
      router.push(isSchoolManagement ? `/dashboard/company/allocations?company_id=${companyId}` : "/dashboard/company/allocations");
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const filteredSchedules = schedules.filter((s: WorkSchedule) => s.company_branch_id === Number(branchId));

  if (isSchoolManagement && !companyId) {
    return (
      <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/allocations">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-amber-800">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-amber-700 leading-relaxed">
              Halaman ini membutuhkan konteks Mitra Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button
                variant="solid"
                size="sm"
                onClick={() => router.push("/dashboard/companies")}
              >
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/allocations">
      <div className="space-y-6 animate-in fade-in duration-200">

      {/* Subpage Header */}
      <SubpageHeader
        title="Alokasikan Cabang & Pembimbing"
        subtitle="Konfigurasi lokasi kantor cabang, mentor industri, dan shift jam kerja harian untuk siswa PKL."
        backUrl={isSchoolManagement ? `/dashboard/company/allocations?company_id=${companyId}` : "/dashboard/company/allocations"}
        icon={UserCheck}
      />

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
            <span className="text-zinc-900 font-bold text-base block">{placement?.student?.full_name || "-"}</span>
          </div>

          <div className="space-y-1">
            <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Nomor Induk Siswa (NIS)</span>
            <span className="text-zinc-800 font-mono block">{placement?.student?.student_number || "-"}</span>
          </div>

          <div className="space-y-1">
            <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Periode PKL</span>
            <span className="text-zinc-800 block">{placement?.internship_period?.name || "-"}</span>
          </div>

          <div className="space-y-1">
            <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Durasi Rencana Magang</span>
            <span className="text-zinc-800 block items-center gap-1.5">
              <Calendar size={14} className="text-zinc-400" />
              {placement?.start_date} s/d {placement?.end_date}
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
            <Select
              id="branchId"
              label="Pilih Kantor Cabang Penugasan"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              options={[{ value: "", label: "-- Pilih Kantor Cabang --" }, ...branches.map((b: CompanyBranch) => ({ value: String(b.id), label: b.name }))]}
              required
            />

            <Select
              id="supervisorId"
              label="Pilih Pembimbing Lapangan (Staf Industri)"
              value={supervisorId}
              onChange={(e) => setSupervisorId(e.target.value)}
              options={[
                { value: "", label: !branchId ? "-- Pilih kantor cabang terlebih dahulu --" : "-- Pilih Pembimbing Lapangan --" }, 
                ...supervisors
                  .filter((s: any) => {
                    if (!branchId) return true;
                    const bList = s.company_branches || [];
                    return bList.length === 0 || bList.some((b: any) => String(b.id) === String(branchId));
                  })
                  .map((s: any) => ({ value: String(s.id), label: `${s.full_name || s.user?.full_name || "Staf"} (${s.position || "Pembimbing"})` }))
              ]}
              required
              disabled={!branchId}
            />
            <p className="text-xs text-zinc-500 mt-1 sm:col-span-1">
              Hanya menampilkan pengguna dengan role Pembimbing Perusahaan yang ditugaskan pada cabang yang dipilih.
            </p>

            {/* Work Schedule Selection */}
            <div className="sm:col-span-2">
              <Select
                id="scheduleId"
                label="Pilih Shift / Jadwal Kerja"
                value={scheduleId}
                onChange={(e) => setScheduleId(e.target.value)}
                options={[
                  { value: "", label: !branchId ? "-- Pilih kantor cabang terlebih dahulu --" : "-- Pilih Shift Kerja --" },
                  ...filteredSchedules.map((s: WorkSchedule) => {
                    const checkInTime = s.check_in_start ? s.check_in_start.substring(0, 5) : "";
                    const checkOutTime = s.check_out_end ? s.check_out_end.substring(0, 5) : "";
                    return { value: String(s.id), label: `${s.name} (${checkInTime} - ${checkOutTime})` };
                  })
                ]}
                required
                disabled={!branchId}
              />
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
    </PermissionGate>
  );
}
