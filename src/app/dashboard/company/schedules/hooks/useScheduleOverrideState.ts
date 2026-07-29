"use client";

import { useState, useEffect, useCallback } from "react";
import { companyService, systemService } from "@/services";
import { BranchOverride, StudentOverride, NationalHoliday } from "@/types";
import { useModalState } from "@/hooks";
import { DEFAULT_PAGE_SIZE } from "@/constants";

export function useScheduleOverrideState(companyId: number | undefined) {
  // View mode states
  const [selectedPlacementId, setSelectedPlacementId] = useState<string>("");
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");

  // Active Tab: "branch" | "student"
  const [activeTab, setActiveTab] = useState<"branch" | "student">("branch");

  // Modals / Overlays States using custom useModalState hook
  const { isOpen: isStudentModalOpen, setIsOpen: setIsStudentModalOpen } = useModalState();
  const { isOpen: isBranchModalOpen, setIsOpen: setIsBranchModalOpen } = useModalState();
  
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
  const [branchOverrides, setBranchOverrides] = useState<BranchOverride[]>([]);
  const [studentOverrides, setStudentOverrides] = useState<StudentOverride[]>([]);

  // Fetch branch overrides from Backend REST API
  const fetchBranchOverrides = useCallback(async () => {
    if (!selectedBranchId) {
      setBranchOverrides([]);
      return;
    }
    setIsLoadingOverrides(true);
    try {
      const params: Record<string, unknown> = {
        per_page: DEFAULT_PAGE_SIZE,
        company_branch_id: selectedBranchId
      };
      if (companyId) {
        params.company_id = companyId;
      }
      const response = await companyService.getBranchCalendarOverrides(params);
      const items = response.data?.data || response.data || [];
      setBranchOverrides(Array.isArray(items) ? items : []);
    } catch (err: unknown) {
      console.error("Gagal mengambil data libur cabang:", err);
    } finally {
      setIsLoadingOverrides(false);
    }
  }, [selectedBranchId, companyId]);

  const [nationalHolidays, setNationalHolidays] = useState<NationalHoliday[]>([]);

  // Fetch National Holidays from Calendar Info Endpoint
  const fetchNationalHolidays = useCallback(async () => {
    try {
      const response = await systemService.getCalendarInfo({ year: currentYear });
      const holidays = response.data?.data?.holidays || response.data?.holidays || [];
      setNationalHolidays(Array.isArray(holidays) ? holidays : []);
    } catch (err) {
      console.error("Gagal mengambil data hari libur nasional:", err);
    }
  }, [currentYear]);

  useEffect(() => {
    if (selectedBranchId) {
      fetchBranchOverrides();
    }
  }, [selectedBranchId, fetchBranchOverrides]);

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
    fetchBranchOverrides
  };
}
