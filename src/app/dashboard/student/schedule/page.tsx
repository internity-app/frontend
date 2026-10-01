"use client";

import React, { useState, useMemo } from "react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { useStudentScheduleQuery } from "@/hooks/queries/student/scheduleOverridesQueries";
import { Calendar as CalendarIcon } from "lucide-react";
import { StudentScheduleCalendarView } from "@/components/ui/StudentScheduleCalendarView";

export default function StudentSchedulePage() {
  const { hasRoleType } = useAuthStore();
  const canAccess = hasRoleType("student");

  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());

  const queryParams = useMemo(() => {
    return {
      month: selectedMonth,
      year: selectedYear,
    };
  }, [selectedMonth, selectedYear]);

  const { data: scheduleData, isLoading } = useStudentScheduleQuery(queryParams);

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((prev) => prev - 1);
    } else {
      setSelectedMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((prev) => prev + 1);
    } else {
      setSelectedMonth((prev) => prev + 1);
    }
  };

  const handleToday = () => {
    const now = new Date();
    setSelectedMonth(now.getMonth() + 1);
    setSelectedYear(now.getFullYear());
  };

  const daysList = useMemo(() => scheduleData?.days ?? [], [scheduleData]);

  return (
    <PermissionGate canAccess={canAccess} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Kalender Jadwal PKL Siswa"
          subtitle="Pantau kalender jam kerja shift harian, override cabang, pengajuan izin, dan hari libur PKL."
          icon={CalendarIcon}
        />

        {/* 4 Stat Cards */}
        

        {/* Dedicated Calendar Component */}
        <StudentScheduleCalendarView
          data={daysList}
          isLoading={isLoading}
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          onToday={handleToday}
        />
      </div>
    </PermissionGate>
  );
}
