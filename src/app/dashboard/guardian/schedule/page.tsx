"use client";

import React, { useState, useMemo } from "react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { useGuardianChildScheduleQuery } from '@/hooks/queries/school/guardiansQueries';
import { useDashboardQuery } from "@/hooks/queries/global/dashboardQueries";
import { Calendar as CalendarIcon } from "lucide-react";
import { GuardianDashboardData } from "@/types";
import { StudentScheduleCalendarView } from "@/components/ui/StudentScheduleCalendarView";
import GuardianStudentSelectorPills from "@/app/dashboard/guardian/_components/GuardianStudentSelectorPills";

export default function GuardianSchedulePage() {
  const { hasRoleType } = useAuthStore();
  const canAccess = hasRoleType("guardian");

  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedChildIndex, setSelectedChildIndex] = useState(0);

  // Fetch guardian's children list from dashboard endpoint
  const { data: dashboardData } = useDashboardQuery(canAccess);
  const studentsList = useMemo(() => {
    if (dashboardData?.role === "guardian") {
      const gData = dashboardData as GuardianDashboardData;
      return gData.students;
    }
    return [];
  }, [dashboardData]);

  const activeChild = studentsList[selectedChildIndex] || studentsList[0];
  const activePlacementId = activeChild?.placement?.id;

  const queryParams = useMemo(() => {
    return {
      month: selectedMonth,
      year: selectedYear,
    };
  }, [selectedMonth, selectedYear]);

  const { data: scheduleData, isLoading } = useGuardianChildScheduleQuery(activePlacementId, queryParams);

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
          title="Kalender Jadwal PKL Anak"
          subtitle="Pantau kalender jam kerja shift harian, lokasi perusahaan, dan libur tempat anak Anda melaksanakan PKL."
          icon={CalendarIcon}
        />

        {/* Multi-Student Selector Pills */}
        {studentsList.length > 1 && (
          <GuardianStudentSelectorPills
            students={studentsList}
            selectedIndex={selectedChildIndex}
            onSelected={setSelectedChildIndex}
          />
        )}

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
