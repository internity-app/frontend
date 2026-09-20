"use client";

import React, { useState, useMemo } from "react";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { useGuardianChildScheduleQuery } from '@/hooks/queries/school/guardiansQueries';
import { useDashboardQuery } from "@/hooks/queries/global/dashboardQueries";
import { Calendar as CalendarIcon, Clock, ShieldCheck, AlertTriangle } from "lucide-react";
import { ScheduleDay, GuardianDashboardData } from "@/types";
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
      return gData.students || [];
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

  const daysList: ScheduleDay[] = useMemo(() => {
    if (scheduleData?.days && scheduleData.days.length > 0) {
      return scheduleData.days;
    }
    if (scheduleData?.daily_schedules && scheduleData.daily_schedules.length > 0) {
      return scheduleData.daily_schedules.map((d) => ({
        date: d.date,
        day: d.day_name,
        is_working_day: d.is_work_day,
        override_source: d.override_name ? "Branch" : null,
        override_type: null,
        work_schedule: d.is_work_day
          ? {
              id: 0,
              company_branch_id: 0,
              name: "Shift Reguler",
              work_start_time: d.work_start_time || "08:00",
              work_end_time: d.work_end_time || "17:00",
              late_after: d.late_after || "08:15",
            }
          : null,
        notes: d.holiday_name || d.override_name || null,
        leave_info: null,
      }));
    }

    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const days: ScheduleDay[] = [];
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(selectedYear, selectedMonth - 1, d);
      const dayIdx = dateObj.getDay();
      const isWeekend = dayIdx === 0 || dayIdx === 6;
      const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

      days.push({
        date: dateStr,
        day: dayNames[dayIdx],
        is_working_day: !isWeekend,
        override_source: null,
        override_type: null,
        work_schedule: !isWeekend
          ? {
              id: 0,
              company_branch_id: 0,
              name: "Shift Reguler",
              work_start_time: "08:00",
              work_end_time: "17:00",
              late_after: "08:15",
            }
          : null,
        notes: isWeekend ? "Libur Akhir Pekan" : null,
        leave_info: null,
      });
    }
    return days;
  }, [scheduleData, selectedMonth, selectedYear]);

  const metrics = useMemo(() => {
    const totalDays = daysList.length;
    const workDays = daysList.filter((d) => d.is_working_day && !d.leave_info).length;
    const holidays = daysList.filter((d) => !d.is_working_day && !d.leave_info).length;
    const leavesOrOverrides = daysList.filter((d) => d.leave_info || d.override_source).length;

    return { totalDays, workDays, holidays, leavesOrOverrides };
  }, [daysList]);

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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Hari Bulan Ini" value={metrics.totalDays} icon={CalendarIcon} variant="primary" />
          <StatCard title="Hari Kerja Efektif" value={metrics.workDays} icon={ShieldCheck} variant="success" />
          <StatCard title="Hari Libur / Non-Kerja" value={metrics.holidays} icon={Clock} variant="navy" />
          <StatCard title="Izin & Override" value={metrics.leavesOrOverrides} icon={AlertTriangle} variant="amber" />
        </div>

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
