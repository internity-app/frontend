"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";

export function useScheduleOverrideState(companyId: number | undefined) {
  // View mode states
  const [selectedPlacementId, setSelectedPlacementId] = useState<string>("");
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");

  // Active Tab: "branch" | "student"
  const [activeTab, setActiveTab] = useState<"branch" | "student">("branch");

  // Modals / Overlays States
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  
  // Delete confirmation modal state
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    isOpen: boolean;
    id: number | null;
    branchName?: string;
    overrideType?: string;
  }>({
    isOpen: false,
    id: null,
  });

  // Form states for Student override
  const [scheduleDate, setScheduleDate] = useState("");
  const [selectedWorkScheduleId, setSelectedWorkScheduleId] = useState("");
  const [notes, setNotes] = useState("");

  // Form states for Branch override
  const [editingOverrideId, setEditingOverrideId] = useState<number | null>(null);
  const [branchStartDate, setBranchStartDate] = useState("");
  const [branchEndDate, setBranchEndDate] = useState("");
  const [overrideType, setOverrideType] = useState("Holiday");
  const [branchNotes, setBranchNotes] = useState("");

  const [isSavingOverride, setIsSavingOverride] = useState(false);
  const [isDeletingOverride, setIsDeletingOverride] = useState(false);
  const [isLoadingOverrides, setIsLoadingOverrides] = useState(false);

  // Interactive Calendar States
  const [currentYear, setCurrentYear] = useState<number>(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(new Date().getMonth()); // 0-indexed
  const [selectedDateStr, setSelectedDateStr] = useState<string>(new Date().toISOString().split("T")[0]);

  // Persistent lists
  const [branchOverrides, setBranchOverrides] = useState<any[]>([]);
  const [studentOverrides, setStudentOverrides] = useState<any[]>([]);

  // Toast notifications state
  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // Fetch branch overrides from Backend REST API
  const fetchBranchOverrides = useCallback(async () => {
    setIsLoadingOverrides(true);
    try {
      const params: any = { per_page: 100 };
      if (selectedBranchId) {
        params.company_branch_id = selectedBranchId;
      }
      const response = await api.get("/v1/company/branch-calendar-overrides", { params });
      const items = response.data?.data || response.data || [];
      setBranchOverrides(Array.isArray(items) ? items : []);
    } catch (err: any) {
      console.error("Gagal mengambil data libur cabang:", err);
    } finally {
      setIsLoadingOverrides(false);
    }
  }, [selectedBranchId]);

  const [nationalHolidays, setNationalHolidays] = useState<any[]>([]);

  // Fetch National Holidays from Calendar Info Endpoint
  const fetchNationalHolidays = useCallback(async () => {
    try {
      const response = await api.get("/v1/system/calendar-info", { params: { year: currentYear } });
      const holidays = response.data?.data?.holidays || response.data?.holidays || [];
      setNationalHolidays(Array.isArray(holidays) ? holidays : []);
    } catch (err) {
      console.error("Gagal mengambil data hari libur nasional:", err);
    }
  }, [currentYear]);

  useEffect(() => {
    fetchBranchOverrides();
  }, [fetchBranchOverrides]);

  useEffect(() => {
    fetchNationalHolidays();
  }, [fetchNationalHolidays]);

  return {
    selectedPlacementId, setSelectedPlacementId,
    selectedBranchId, setSelectedBranchId,
    activeTab, setActiveTab,
    isStudentModalOpen, setIsStudentModalOpen,
    isBranchModalOpen, setIsBranchModalOpen,
    deleteConfirmModal, setDeleteConfirmModal,
    scheduleDate, setScheduleDate,
    selectedWorkScheduleId, setSelectedWorkScheduleId,
    notes, setNotes,
    editingOverrideId, setEditingOverrideId,
    branchStartDate, setBranchStartDate,
    branchEndDate, setBranchEndDate,
    overrideType, setOverrideType,
    branchNotes, setBranchNotes,
    isSavingOverride, setIsSavingOverride,
    isDeletingOverride, setIsDeletingOverride,
    isLoadingOverrides,
    currentYear, setCurrentYear,
    currentMonth, setCurrentMonth,
    selectedDateStr, setSelectedDateStr,
    branchOverrides, setBranchOverrides,
    studentOverrides, setStudentOverrides,
    nationalHolidays, setNationalHolidays,
    fetchBranchOverrides,
    toast, setToast,
    showToast
  };
}
