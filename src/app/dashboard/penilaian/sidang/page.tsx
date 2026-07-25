"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import SearchInput from "@/components/ui/SearchInput";
import Modal from "@/components/ui/Modal";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Toast from "@/components/ui/Toast";
import MissingRelationAlert from "@/components/ui/MissingRelationAlert";
import Badge from "@/components/ui/Badge";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import SubpageHeader from "@/components/ui/SubpageHeader";
import StatCard from "@/components/ui/StatCard";
import { 
  Award, 
  Search, 
  CheckCircle2, 
  Lock, 
  User, 
  Save, 
  FileText, 
  BookOpen, 
  AlertCircle,
  AlertTriangle,
  ShieldAlert
} from "lucide-react";

export default function SchoolSidangAssessmentsPage() {
  const { user, isLoading: authLoading, hasRole, hasPermission } = useAuth();
  const router = useRouter();

  // Search State
  const [search, setSearch] = useState("");

  // Scoring Modal State
  const [selectedPlacement, setSelectedPlacement] = useState<any>(null);
  const [scoresMap, setScoresMap] = useState<Record<number, number>>({});

  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "success" as "success" | "info" | "error" });

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // Check Permissions
  const canRead = hasRole("Super Admin") || hasPermission("sidang-assessments:read");
  const canCreate = hasRole("Super Admin") || hasPermission("sidang-assessments:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("sidang-assessments:update");
  const canDelete = hasRole("Super Admin") || hasPermission("sidang-assessments:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [placementsList, setPlacementsList] = useState<any[]>([]);
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const [schoolAssessmentsList, setSchoolAssessmentsList] = useState<any[]>([]);
  
  const [templateDetail, setTemplateDetail] = useState<any>(null);
  const [isLoadingTemplateDetail, setIsLoadingTemplateDetail] = useState(false);

  const [isSubmitPending, setIsSubmitPending] = useState(false);
  const isSubmitPendingRef = useRef(false);

  // 1. Fetch active placements
  const fetchPlacements = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoadingPlacements(true);
      const params: Record<string, unknown> = {
        page: 1,
        per_page: 10,
        status: "Active"
      };
      if (search.trim()) params.search = search.trim();
      const res = await api.get("/v1/school/placements", { params });
      setPlacementsList(res.data?.data?.data || res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingPlacements(false);
    }
  };

  const isWaliKelas = hasRole("Wali Kelas");
  const isKaprog = hasRole("Kaprog/Kaprodi");
  const isPembimbing = hasRole("Pembimbing Sekolah");

  const filteredPlacementsList = useMemo(() => {
    let list = placementsList;
    if (isWaliKelas && user?.profile?.class_name) {
      list = list.filter((p: any) => p.student?.class?.name === user?.profile?.class_name);
    }
    if (isKaprog && user?.profile?.major_name) {
      list = list.filter((p: any) => p.student?.class?.major?.name === user?.profile?.major_name);
    }
    if (isPembimbing && user?.profile?.id) {
      list = list.filter((p: any) => p.school_supervisor_id === user?.profile?.id || p.school_supervisor?.id === user?.profile?.id);
    }
    return list;
  }, [placementsList, isWaliKelas, isKaprog, isPembimbing, user]);

  useEffect(() => {
    fetchPlacements();
  }, [search, authLoading, canRead]);

  // 2. Fetch completed school assessments history
  const fetchAssessments = async () => {
    if (authLoading || !canRead) return;
    try {
      const res = await api.get("/v1/school/assessments", { params: {} });
      setSchoolAssessmentsList(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Gagal mengambil daftar penilaian sidang:", err);
      setSchoolAssessmentsList([]);
    }
  };

  useEffect(() => {
    fetchAssessments();
  }, [authLoading, canRead]);

  // 3. Template Detail query for selected placement
  const templateId = selectedPlacement?.school_assessment_template?.id || selectedPlacement?.school_assessment_template_id;

  useEffect(() => {
    if (!selectedPlacement || !templateId) {
      setTemplateDetail(null);
      return;
    }

    let isMounted = true;
    const fetchTemplateDetail = async () => {
      try {
        setIsLoadingTemplateDetail(true);
        const res = await api.get(`/v1/school/assessment-templates/${templateId}`);
        if (isMounted) {
          setTemplateDetail(res.data?.data || res.data || null);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setIsLoadingTemplateDetail(false);
      }
    };

    fetchTemplateDetail();
    return () => { isMounted = false; };
  }, [selectedPlacement, templateId]);

  const handleOpenScoringModal = (placement: any) => {
    setSelectedPlacement(placement);
    setScoresMap({});
  };

  const handleScoreChange = (itemId: number, value: string) => {
    const num = Math.min(100, Math.max(0, Number(value) || 0));
    setScoresMap(prev => ({ ...prev, [itemId]: num }));
  };

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitPendingRef.current || !selectedPlacement || !templateId) {
      showToast("Validasi Gagal", "Placement siswa tidak memiliki Template Penilaian Sidang yang valid.", "info");
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
      return;
    }

    isSubmitPendingRef.current = true;
    setIsSubmitPending(true);

    const items = templateDetail?.items || [];
    if (items.length === 0) {
      showToast("Validasi Gagal", "Template sidang belum memiliki kriteria aspek.", "info");
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
      return;
    }

    for (const item of items) {
      if (scoresMap[item.id] === undefined || scoresMap[item.id] === null) {
        showToast("Validasi Gagal", `Skor untuk aspek '${item.aspect || item.name}' wajib diisi.`, "info");
        isSubmitPendingRef.current = false;
        setIsSubmitPending(false);
        return;
      }
    }

    const payload = {
      internship_placement_id: selectedPlacement.id,
      school_assessment_template_id: Number(templateId),
      scores: items.map((i: any) => ({
        school_assessment_template_item_id: i.id,
        score: Number(scoresMap[i.id]) || 0
      }))
    };

    try {
      await api.post("/v1/school/assessments", payload);
      showToast("Penilaian Berhasil", `Nilai ujian sidang untuk ${selectedPlacement.student?.full_name} berhasil disimpan!`, "success");
      setSelectedPlacement(null);
      fetchAssessments();
      fetchPlacements();
    } catch (err: any) {
      showToast("Gagal Menyimpan", err.response?.data?.message || "Terjadi kesalahan saat menyimpan nilai sidang.", "error");
    } finally {
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
    }
  };

  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan") || hasRole("Admin Pembimbing Perusahaan");
  const companyId = user?.company_id || user?.profile?.company_id || (user as any)?.companySupervisor?.company_id;

  const isSchoolSupervisor = hasRole("Pembimbing Sekolah");
  const supervisorId = user?.profile?.school_supervisor_id || (user as any)?.schoolSupervisor?.id;

  const classId = user?.profile?.class_id || (user as any)?.teacherClass?.id;
  const majorId = user?.profile?.major_id || (user as any)?.headOfMajor?.id;

  if (!authLoading && isCompanyUser && !companyId) return <MissingRelationAlert type="company" />;
  if (!authLoading && isSchoolSupervisor && !supervisorId) return <MissingRelationAlert type="supervisor" />;
  if (!authLoading && isWaliKelas && !classId) return <MissingRelationAlert type="class" />;
  if (!authLoading && isKaprog && !majorId) return <MissingRelationAlert type="major" />;

  if (!canRead) {
    return (
      <div className="p-8 text-center bg-white rounded-lg border border-zinc-200">
        <Lock size={40} className="mx-auto text-red-500 mb-3" />
        <h3 className="font-bold text-zinc-900 text-lg">Akses Ditolak</h3>
        <p className="text-sm text-zinc-500 mt-1">Anda tidak memiliki izin untuk menginput Nilai Ujian Sidang PKL.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
      {/* Subpage Header */}
      <SubpageHeader
        title="Penilaian Ujian Sidang PKL (Sekolah)"
        subtitle="Input skor ujian sidang presentasi & laporan PKL siswa oleh penguji/guru sekolah."
        backUrl="/dashboard"
        icon={BookOpen}
      />

      {/* Metrik Statistik StatCard */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Siswa PKL"
          value={filteredPlacementsList.length}
          icon={User}
        />
        <StatCard
          title="Telah Dinilai Sidang"
          value={filteredPlacementsList.filter((p: any) => schoolAssessmentsList.some((a: any) => a.internship_placement_id === p.id)).length}
          icon={CheckCircle2}
        />
        <StatCard
          title="Menunggu Sidang"
          value={filteredPlacementsList.filter((p: any) => !schoolAssessmentsList.some((a: any) => a.internship_placement_id === p.id)).length}
          icon={AlertTriangle}
        />
      </div>

      {/* Card Filter & Search */}
      <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="w-full md:w-80">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari nama siswa atau NIS..."
          />
        </div>
      </div>

      {/* Table Placements for Sidang */}
      <div className="bg-white rounded-lg border border-zinc-200 overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NAMA SISWA</TableHead>
              <TableHead>JURUSAN</TableHead>
              <TableHead>TEMPLATE SIDANG</TableHead>
              <TableHead>STATUS PENILAIAN</TableHead>
              <TableHead className="text-right">AKSI</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoadingPlacements ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
                  Memuat data penempatan siswa...
                </TableCell>
              </TableRow>
            ) : filteredPlacementsList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
                  Belum ada siswa penempatan aktif.
                </TableCell>
              </TableRow>
            ) : (
              filteredPlacementsList.map((p: any) => {
                const existingAssessment = schoolAssessmentsList.find((a: any) => a.internship_placement_id === p.id);
                const isEvaluated = Boolean(existingAssessment);
                const templateName = p.school_assessment_template?.name || p.assessment_template?.name || "-";

                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-bold text-zinc-900">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-full bg-blue-50 text-blue-600 shrink-0">
                          <User size={16} />
                        </div>
                        <div>
                          <span>{p.student?.full_name || "Siswa"}</span>
                          <span className="block text-[11px] font-mono font-normal text-zinc-500">
                            NIS: {p.student?.student_number || "-"}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-zinc-700 font-medium">
                      {p.student?.major?.name || "Program Keahlian"}
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-zinc-800">
                      {templateName}
                    </TableCell>
                    <TableCell className="text-xs">
                      {isEvaluated ? (
                        <Badge variant="success"><CheckCircle2 size={12} /> Sudah Dinilai (Skor: {existingAssessment?.total_score || "-"})</Badge>
                      ) : (
                        <Badge variant="neutral">Belum Dinilai</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="flex justify-end">
                        {isEvaluated ? (
                          canUpdate ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenScoringModal(p)}
                              className="flex items-center gap-1.5 cursor-pointer"
                            >
                              <Award size={14} />
                              Sunting Nilai
                            </Button>
                          ) : (
                            <span className="text-zinc-400 font-semibold">-</span>
                          )
                        ) : (
                          canCreate ? (
                            <Button
                              variant="solid"
                              size="sm"
                              onClick={() => handleOpenScoringModal(p)}
                              className="flex items-center gap-1.5 cursor-pointer"
                            >
                              <Award size={14} />
                              Beri Nilai Sidang
                            </Button>
                          ) : (
                            <span className="text-zinc-400 font-semibold">-</span>
                          )
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modal Scoring Sidang */}
      <Modal
        isOpen={Boolean(selectedPlacement)}
        onClose={() => setSelectedPlacement(null)}
        title={`Input Nilai Sidang PKL: ${selectedPlacement?.student?.full_name || "Siswa"}`}
        size="lg"
      >
        <form onSubmit={handleSubmitScore} className="space-y-4">
          <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 text-xs space-y-1">
            <span className="font-bold text-zinc-900 block">
              Template Penilaian Sidang: {selectedPlacement?.school_assessment_template?.name || selectedPlacement?.assessment_template?.name || "Standard Sekolah"}
            </span>
            <span className="text-zinc-500 block">
              Program Keahlian: {selectedPlacement?.student?.major?.name || "-"}
            </span>
          </div>

          {isLoadingTemplateDetail ? (
            <div className="py-8 text-center text-xs text-zinc-400">
              Memuat item kriteria sidang...
            </div>
          ) : templateDetail?.items ? (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
                <span className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                  Kriteria Aspek Sidang ({templateDetail.items.length} Aspek)
                </span>
                <span className="text-xs font-semibold text-zinc-500">Rentang Skor: 0 - 100</span>
              </div>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {templateDetail.items.map((item: any, idx: number) => (
                  <div key={item.id} className="p-3 bg-zinc-50 rounded-lg border border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-zinc-900 flex items-center gap-1.5">
                        <span className="text-blue-600">#{idx + 1}</span> {item.aspect || item.name}
                      </span>
                      <span className="text-[11px] text-zinc-500 block">
                        Bobot Persentase: <strong className="text-zinc-700">{item.weight}%</strong>
                      </span>
                    </div>

                    <div className="w-full md:w-32 flex items-center gap-2 shrink-0">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={scoresMap[item.id] !== undefined ? scoresMap[item.id] : ""}
                        onChange={(e) => handleScoreChange(item.id, e.target.value)}
                        placeholder="Nilai (0-100)"
                        className="bg-white font-bold text-center text-sm"
                        required
                      />
                      <span className="text-xs font-bold text-zinc-400">/ 100</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-red-500">
              Gagal memuat kriteria aspek template sidang.
            </div>
          )}

          <div className="flex items-center justify-end mt-6 pt-4 border-t border-zinc-100 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedPlacement(null)}
              disabled={isSubmitPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              size="sm"
              disabled={isSubmitPending || !templateDetail}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={14} />
              {isSubmitPending ? "Menyimpan..." : "Simpan Nilai Sidang"}
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
