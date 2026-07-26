"use client";

import { useState } from "react";

export function useAttendanceValidationState() {
  // Filters State
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage] = useState<number>(15);

  // Modals & States

  const [selectedAttendance, setSelectedAttendance] = useState<any>(null);
  const [notes, setNotes] = useState<string>("");
  const [isOvertime, setIsOvertime] = useState<boolean>(false);
  const [verificationStatus, setVerificationStatus] = useState<string>("Approved");
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState<boolean>(false);

  // Force Check-Out Modal
  const [isForceCheckoutOpen, setIsForceCheckoutOpen] = useState<boolean>(false);
  const [forceCheckoutTime, setForceCheckoutTime] = useState<string>("17:05");

  // Manual Attendance Modal (HP Rusak)
  const [isManualAbsenOpen, setIsManualAbsenOpen] = useState<boolean>(false);
  const [selectedStudentForManual, setSelectedStudentForManual] = useState<any>(null);
  const [isStoringManual, setIsStoringManual] = useState<boolean>(false);


  return {
    selectedDate, setSelectedDate,
    searchQuery, setSearchQuery,
    currentPage, setCurrentPage,
    itemsPerPage,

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
