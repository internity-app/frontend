"use client";

import { useState } from "react";
import { AttendanceRecord, Student } from "@/types";
import { usePagination, useModalState } from "@/hooks";

export function useAttendanceValidationState() {
  // Filters State using custom usePagination hook
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const { currentPage, perPage: itemsPerPage, setPerPage: setItemsPerPage, goToPage: setCurrentPage } = usePagination({ initialPerPage: 15 });

  // Modals & States using custom useModalState hook
  const { isOpen: isVerifyModalOpen, setIsOpen: setIsVerifyModalOpen, selectedData: selectedAttendance, setSelectedData: setSelectedAttendance } = useModalState<AttendanceRecord>();
  const [notes, setNotes] = useState<string>("");
  const [isOvertime, setIsOvertime] = useState<boolean>(false);
  const [verificationStatus, setVerificationStatus] = useState<string>("Approved");

  // Force Check-Out Modal
  const [isForceCheckoutOpen, setIsForceCheckoutOpen] = useState<boolean>(false);
  const [forceCheckoutTime, setForceCheckoutTime] = useState<string>("17:05");

  // Manual Attendance Modal (HP Rusak) using custom useModalState hook
  const { isOpen: isManualAbsenOpen, setIsOpen: setIsManualAbsenOpen, selectedData: selectedStudentForManual, setSelectedData: setSelectedStudentForManual } = useModalState<Student>();
  const [isStoringManual, setIsStoringManual] = useState<boolean>(false);

  return {
    selectedDate, setSelectedDate,
    searchQuery, setSearchQuery,
    currentPage, setCurrentPage,
    itemsPerPage, setItemsPerPage,

    selectedAttendance, setSelectedAttendance,
    notes, setNotes,
    isOvertime, setIsOvertime,
    verificationStatus, setVerificationStatus,
    isVerifyModalOpen, setIsVerifyModalOpen,
    isForceCheckoutOpen, setIsForceCheckoutOpen,
    forceCheckoutTime, setForceCheckoutTime,
    isManualAbsenOpen, setIsManualAbsenOpen,
    selectedStudentForManual, setSelectedStudentForManual,
    isStoringManual, setIsStoringManual
  };
}
