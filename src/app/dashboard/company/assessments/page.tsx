"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import Modal from "@/components/ui/Modal";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Toast from "@/components/ui/Toast";
import MissingRelationAlert from "@/components/ui/MissingRelationAlert";
import { api } from "@/lib/api";
import SubpageHeader from "@/components/ui/SubpageHeader";
import StatCard from "@/components/ui/StatCard";
import SearchInput from "@/components/ui/SearchInput";
import { Building2, 
  CheckCircle2, 
  AlertTriangle, 
  Lock, 
  Award, 
  User, 
  Calendar, 
  Save, 
  Percent, 
  FileText, 
  Layers, ShieldAlert } from "lucide-react";

export default function CompanyAssessmentsPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, hasRole, hasPermission } = useAuth();

  // Role & Scope Resolution
  const isKaprog = hasRole("Kaprog") || hasRole("Kaprog/Kaprodi");
  const isWaliKelas = hasRole("Wali Kelas");
  const isPembimbingSekolah = hasRole("Pembimbing Sekolah");
  const isAdminPerusahaan = hasRole("Admin Perusahaan");
  const isPembimbingPerusahaan = hasRole("Pembimbing Perusahaan");
  const isOrangTua = hasRole("Orang Tua") || hasRole("Wali");

  const activeUser = user || null;
  const myId = activeUser?.profile?.id || activeUser?.id;
  const majorId = activeUser?.profile?.major_id || (activeUser as any)?.major_id || (activeUser?.profile as any)?.major?.id;
  const classId = activeUser?.profile?.class_id || (activeUser as any)?.class_id || (activeUser?.profile as any)?.class?.id;
  const companyId = activeUser?.company_id || activeUser?.profile?.company_id || (activeUser as any)?.companySupervisor?.company_id;
  const myStudentId = activeUser?.profile?.student_id || (activeUser as any)?.student_id;


  // Search & Filter State
  const [search, setSearch] = useState("");

  // Scoring Modal State
  const [selectedPlacement, setSelectedPlacement] = useState<any>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [scoresMap, setScoresMap] = useState<Record<number, number>>({});

  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "success" as "success" | "info" | "error" });

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // Queries
  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("industry-assessments:read");
  const canCreate = isSuperAdmin || hasPermission("industry-assessments:create");
  const canUpdate = isSuperAdmin || hasPermission("industry-assessments:update");

  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // Manual States
  const [placementsList, setPlacementsList] = useState<any[]>([]);
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const [templatesList, setTemplatesList] = useState<any[]>([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);

  const [companyAssessmentsList, setCompanyAssessmentsList] = useState<any[]>([]);
  const [isSubmitPending, setIsSubmitPending] = useState(false);
  const isSubmitPendingRef = useRef(false);

  // 1. Fetch Placements
  const fetchPlacements = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoadingPlacements(true);
      const params: Record<string, unknown> = {
        page: 1,
        per_page: 10,
        status: "Active"
      };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (companyId) {
        params.company_id = String(companyId);
      }
      const res = await api.get("/v1/school/placements", { params });
      setPlacementsList(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingPlacements(false);
    }
  };

  useEffect(() => {
    fetchPlacements();
  }, [search, companyId, authLoading, canRead]);

  // 2. Fetch Templates
  const fetchTemplates = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoadingTemplates(true);
      const params: Record<string, unknown> = {
        page: 1,
        per_page: 10
      };
      if (companyId) {
        params.company_id = companyId;
      }
      const res = await api.get("/v1/company/assessment-templates", { params });
      setTemplatesList(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingTemplates(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, [companyId, authLoading, canRead]);

  // 3. Fetch Completed Assessments History
  const fetchAssessments = async () => {
    if (authLoading || !canRead) return;
    try {
      const res = await api.get("/v1/company/assessments", { params: {} });
      setCompanyAssessmentsList(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Gagal mengambil data penilaian industri:", err);
      setCompanyAssessmentsList([]);
    }
  };

  useEffect(() => {
    fetchAssessments();
  }, [authLoading, canRead]);

  // Handle open modal scoring for a placement
  const handleOpenScoringModal = (placement: any) => {
    setSelectedPlacement(placement);
    // If company has exactly 1 template, pre-select it
    if (templatesList.length === 1) {
      setSelectedTemplateId(String(templatesList[0].id));
    } else {
      setSelectedTemplateId("");
    }
    setScoresMap({});
  };

  const selectedTemplate = templatesList.find((t: any) => String(t.id) === selectedTemplateId);

  const handleScoreChange = (itemId: number, value: string) => {
    const num = Math.min(100, Math.max(0, Number(value) || 0));
    setScoresMap(prev => ({ ...prev, [itemId]: num }));
  };

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitPendingRef.current || !selectedPlacement) return;
    isSubmitPendingRef.current = true;
    setIsSubmitPending(true);

    if (!selectedTemplateId || !selectedTemplate) {
      showToast("Validasi Gagal", "Silakan pilih standar template penilaian PKL terlebih dahulu.", "info");
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
      return;
    }

    const items = selectedTemplate.items || [];
    if (items.length === 0) {
      showToast("Validasi Gagal", "Template yang dipilih belum memiliki item kriteria aspek.", "info");
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
      return;
    }

    // Check all scores entered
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
      company_assessment_template_id: Number(selectedTemplateId),
      scores: items.map((i: any) => ({
        company_assessment_template_item_id: i.id,
        score: Number(scoresMap[i.id]) || 0
      }))
    };

    try {
      await api.post("/v1/company/assessments", payload);
      showToast("Penilaian Berhasil", `Nilai evaluasi PKL untuk ${selectedPlacement.student?.full_name} berhasil disimpan!`, "success");
      setSelectedPlacement(null);
      fetchAssessments();
      fetchPlacements();
    } catch (err: any) {
      showToast("Gagal Menyimpan", err.response?.data?.message || "Terjadi kesalahan saat menyimpan nilai industri.", "error");
    } finally {
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
    }
  };

  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan") || hasRole("Admin Pembimbing Perusahaan");
  const userCompanyId = user?.company_id || user?.profile?.company_id || (user as any)?.companySupervisor?.company_id;

  const isSchoolSupervisor = hasRole("Pembimbing Sekolah");
  const supervisorId = user?.profile?.school_supervisor_id || (user as any)?.schoolSupervisor?.id;

  if (!authLoading && isCompanyUser && !userCompanyId) return <MissingRelationAlert type="company" />;
  if (!authLoading && isSchoolSupervisor && !supervisorId) return <MissingRelationAlert type="supervisor" />;

  if (!authLoading && !canRead) {
    return (
      <div className="p-8 text-center bg-white rounded-lg border border-zinc-200">
        <Lock size={40} className="mx-auto text-red-500 mb-3" />
        <h3 className="font-bold text-zinc-900 text-lg">Akses Ditolak</h3>
        <p className="text-sm text-zinc-500 mt-1">Halaman ini khusus untuk Pembimbing dan Admin Perusahaan Mitra.</p>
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
        title="Penilaian Siswa PKL (Industri)"
        subtitle="Berikan nilai evaluasi kinerja, disiplin, dan keahlian teknis siswa PKL menggunakan kriteria standar perusahaan Anda."
        backUrl="/dashboard"
        icon={Award}
      />

      {/* Metrik Statistik StatCard */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Siswa PKL"
          value={placementsList.length}
          icon={User}
        />
        <StatCard
          title="Telah Dinilai"
          value={placementsList.filter((p: any) => companyAssessmentsList.some((a: any) => a.internship_placement_id === p.id)).length}
          icon={CheckCircle2}
        />
        <StatCard
          title="Menunggu Penilaian"
          value={placementsList.filter((p: any) => !companyAssessmentsList.some((a: any) => a.internship_placement_id === p.id)).length}
          icon={AlertTriangle}
        />
      </div>

      {/* Kasus A: Jika Perusahaan Belum Memiliki Template Penilaian (0 Template) */}
      {!isLoadingTemplates && templatesList.length === 0 && (
        <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-800">
          <AlertTriangle size={20} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold text-sm text-amber-900">Perusahaan Anda Belum Mengatur Standar Template Penilaian</p>
            <p className="leading-relaxed">
              Perusahaan Anda belum mengatur standar kriteria nilai. Minta Admin Pembimbing Anda untuk membuat minimal 1 Template Penilaian di menu <strong>Template Penilaian Industri</strong> agar fitur pemberian nilai terbuka.
            </p>
          </div>
        </div>
      )}

      {/* Card Filter & Search */}
      <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="w-full md:w-80">
          <SearchInput
            value={search}
            onChange={(val) => setSearch(val)}
            placeholder="Cari nama siswa atau NIS..."
          />
        </div>
      </div>

      {/* Table Placements for Scoring */}
      <div className="bg-white rounded-lg border border-zinc-200 overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NAMA SISWA</TableHead>
              <TableHead>SEKOLAH / SISWA</TableHead>
              <TableHead>PERIODE PKL</TableHead>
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
            ) : placementsList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
                  Belum ada siswa magang yang ditempatkan di perusahaan Anda.
                </TableCell>
              </TableRow>
            ) : (
              placementsList.map((p: any) => {
                const existingAssessment = companyAssessmentsList.find((a: any) => a.internship_placement_id === p.id);
                const isEvaluated = Boolean(existingAssessment);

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
                      {p.student?.school?.name || "SMK Mitra"}
                    </TableCell>
                    <TableCell className="text-xs text-zinc-600">
                      <span className="font-semibold text-zinc-800">{p.internship_period?.name || "-"}</span>
                    </TableCell>
                    <TableCell className="text-xs">
                      {isEvaluated ? (
                        <Badge variant="success">
                          Sudah Dinilai (Skor: {existingAssessment?.total_score || "-"})
                        </Badge>
                      ) : (
                        <Badge variant="neutral">
                          Belum Dinilai
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="flex justify-end">
                        <Button
                          variant={isEvaluated ? "outline" : "solid"}
                          size="sm"
                          disabled={templatesList.length === 0 || (!canCreate && !canUpdate)}
                          onClick={() => handleOpenScoringModal(p)}
                          className="flex items-center gap-1.5 cursor-pointer"
                        >
                          <Award size={14} />
                          {isEvaluated ? "Sunting Nilai" : "Beri Nilai Siswa"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modal Selection & Scoring On-The-Fly */}
      <Modal
        isOpen={Boolean(selectedPlacement)}
        onClose={() => setSelectedPlacement(null)}
        title={`Penilaian Evaluasi PKL: ${selectedPlacement?.student?.full_name || "Siswa"}`}
        size="lg"
      >
        <form onSubmit={handleSubmitScore} className="space-y-5">
          {/* Section 1: Template Selection Dropdown On-The-Fly */}
          <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-100 space-y-2">
            <Select
              label="Pilih Standar Template PKL untuk Siswa ini *"
              id="select_template"
              value={selectedTemplateId}
              onChange={(e) => {
                setSelectedTemplateId(e.target.value);
                setScoresMap({});
              }}
              options={[
                { value: "", label: "-- Pilih Template Kriteria Industri --" },
                ...templatesList.map((t: any) => ({
                  value: t.id.toString(),
                  label: `${t.name} (${t.items?.length || 0} Aspek Kriteria)`
                }))
              ]}
            />
            <p className="text-[11px] text-zinc-500">
              Template ini akan direkam langsung ke riwayat nilai evaluasi industri siswa.
            </p>
          </div>

          {/* Section 2: Items Aspect Input Scores */}
          {selectedTemplate ? (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
                <span className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                  Kriteria Aspek Penilaian ({selectedTemplate.items?.length || 0} Aspek)
                </span>
                <span className="text-xs font-semibold text-zinc-500">
                  Rentang Skor: 0 - 100
                </span>
              </div>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {selectedTemplate.items?.map((item: any, idx: number) => (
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
            <div className="py-8 text-center border-2 border-dashed border-zinc-200 rounded-lg text-zinc-400 text-xs">
              <Layers size={28} className="mx-auto mb-2 opacity-50" />
              Silakan pilih salah satu template kriteria di atas untuk memunculkan form nilai.
            </div>
          )}

          {/* Action Footer */}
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
              disabled={isSubmitPending || !selectedTemplateId}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={14} />
              {isSubmitPending ? "Menyimpan Nilai..." : "Simpan Nilai Evaluasi PKL"}
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
