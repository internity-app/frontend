"use client";

import { useState, useEffect } from "react";

export function useScheduleOverrideState(companyId: number | undefined) {
  // View mode states
  const [selectedPlacementId, setSelectedPlacementId] = useState<string>("");
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");

  // Modals / Overlays States
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);

  // Form states for Student override
  const [scheduleDate, setScheduleDate] = useState("");
  const [selectedWorkScheduleId, setSelectedWorkScheduleId] = useState("");
  const [notes, setNotes] = useState("");

  // Form states for Branch override
  const [branchStartDate, setBranchStartDate] = useState("");
  const [branchEndDate, setBranchEndDate] = useState("");
  const [overrideType, setOverrideType] = useState("Holiday");
  const [branchNotes, setBranchNotes] = useState("");

  const [isSavingOverride, setIsSavingOverride] = useState(false);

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

  // Load cache overrides from localStorage
  useEffect(() => {
    if (typeof window !== "undefined" && companyId) {
      const storedBranches = localStorage.getItem(`branch_overrides_${companyId}`);
      if (storedBranches) {
        try { setBranchOverrides(JSON.parse(storedBranches)); } catch (e) { console.error(e); }
      }
      const storedStudents = localStorage.getItem(`student_overrides_${companyId}`);
      if (storedStudents) {
        try { setStudentOverrides(JSON.parse(storedStudents)); } catch (e) { console.error(e); }
      }
    }
  }, [companyId]);

  return {
    selectedPlacementId, setSelectedPlacementId,
    selectedBranchId, setSelectedBranchId,
    isStudentModalOpen, setIsStudentModalOpen,
    isBranchModalOpen, setIsBranchModalOpen,
    scheduleDate, setScheduleDate,
    selectedWorkScheduleId, setSelectedWorkScheduleId,
    notes, setNotes,
    branchStartDate, setBranchStartDate,
    branchEndDate, setBranchEndDate,
    overrideType, setOverrideType,
    branchNotes, setBranchNotes,
    isSavingOverride, setIsSavingOverride,
    currentYear, setCurrentYear,
    currentMonth, setCurrentMonth,
    selectedDateStr, setSelectedDateStr,
    branchOverrides, setBranchOverrides,
    studentOverrides, setStudentOverrides,
    toast, setToast,
    showToast
  };
}
