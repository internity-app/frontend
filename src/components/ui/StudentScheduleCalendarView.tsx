"use client";

import React, { useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { ScheduleDay } from "@/types";
import { ChevronLeft, ChevronRight, Clock, Sparkles, LayoutGrid, List, AlertCircle, CheckCircle2, Palmtree, UserX } from "lucide-react";

interface Props {
  data: ScheduleDay[];
  isLoading: boolean;
  selectedMonth: number;
  selectedYear: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
}

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const DAYS_SHORT = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Ming"];
const DAYS_FULL = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export function StudentScheduleCalendarView({
  data,
  isLoading,
  selectedMonth,
  selectedYear,
  onPrevMonth,
  onNextMonth,
  onToday,
}: Props) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const currentMonthName = MONTH_NAMES[selectedMonth - 1] || "";

  if (isLoading) {
    return (
      <div className="bg-white border border-slate-200/80 rounded-lg shadow-xs overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-200 flex items-center justify-between">
          <div className="h-7 w-48 bg-slate-50 animate-pulse rounded-md" />
          <div className="h-8 w-32 bg-slate-50 animate-pulse rounded-md" />
        </div>
        <div className="flex flex-col items-center justify-center h-96 gap-3">
          <div className="animate-spin rounded-full h-9 w-9 border-3 border-teal-internity border-t-transparent" />
          <span className="text-xs font-semibold text-slate-500">Memuat kalender jadwal PKL...</span>
        </div>
      </div>
    );
  }

  // Calculate day of week index for 1st day of month (0 = Senin, 6 = Minggu)
  const firstDayStr = data.length > 0 ? data[0].date : null;
  let startDayOfWeekIndex = 0;
  if (firstDayStr) {
    const parts = firstDayStr.split("-").map(Number);
    if (parts.length === 3) {
      const dObj = new Date(parts[0], parts[1] - 1, parts[2]);
      const dayOfWeek = dObj.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
      startDayOfWeekIndex = (dayOfWeek + 6) % 7; // 0 = Mon, ..., 6 = Sun
    }
  }

  const emptyCellsBefore = Array.from({ length: startDayOfWeekIndex });

  return (
    <div className="bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Calendar Header with Controls */}
      <div className="p-4 sm:p-5 border-b border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-md bg-teal-internity/10 text-teal-internity shrink-0">
            <Sparkles size={20} />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-navy-internity flex items-center gap-2">
              {currentMonthName} {selectedYear}
            </h3>
            <p className="text-xs text-slate-500">Kalender jam kerja shift harian, izin, dan hari libur PKL</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5">
          {/* View Switcher Toggle (Grid vs List) */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50/60 p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                viewMode === "grid"
                  ? "bg-white text-navy-internity shadow-2xs border border-slate-200/60"
                  : "text-slate-500 hover:text-navy-internity"
              }`}
              title="Tampilan Kalender Grid"
            >
              <LayoutGrid size={14} />
              <span>Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                viewMode === "list"
                  ? "bg-white text-navy-internity shadow-2xs border border-slate-200/60"
                  : "text-slate-500 hover:text-navy-internity"
              }`}
              title="Tampilan Daftar Harian"
            >
              <List size={14} />
              <span>Daftar</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={onToday}
              className="text-xs font-semibold px-2.5 py-1.5 h-8"
            >
              Bulan Ini
            </Button>
            <div className="flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden">
              <button
                type="button"
                onClick={onPrevMonth}
                className="p-1.5 text-slate-400 hover:bg-slate-50 hover:text-navy-internity transition border-r border-slate-200 cursor-pointer"
                title="Bulan Sebelumnya"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="px-2.5 text-xs font-bold text-navy-internity select-none">
                {String(selectedMonth).padStart(2, "0")} / {selectedYear}
              </span>
              <button
                type="button"
                onClick={onNextMonth}
                className="p-1.5 text-slate-400 hover:bg-slate-50 hover:text-navy-internity transition border-l border-slate-200 cursor-pointer"
                title="Bulan Berikutnya"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Grid Mode */}
      {viewMode === "grid" ? (
        <div className="overflow-x-auto">
          <div className="min-w-3xl">
            {/* Days Header */}
            <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/40">
              {DAYS_FULL.map((d, idx) => (
                <div
                  key={d}
                  className={`py-2.5 px-2 text-center text-xs font-bold uppercase tracking-wider ${
                    idx >= 5 ? "text-rose-600 bg-rose-50/40" : "text-navy-internity"
                  }`}
                >
                  <span className="hidden sm:inline">{d}</span>
                  <span className="sm:hidden">{DAYS_SHORT[idx]}</span>
                </div>
              ))}
            </div>

            {/* Grid Days */}
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-200/60 bg-slate-200/20">
              {/* Empty padding cells before first day */}
              {emptyCellsBefore.map((_, idx) => (
                <div key={`empty-${idx}`} className="bg-slate-50/30 min-h-27.5 p-2" />
              ))}

              {/* Real day cells */}
              {data.map((item) => {
                const dayNum = parseInt(item.date.split("-")[2], 10);
                const hasLeave = Boolean(item.leave_info);
                const hasOverride = Boolean(item.override_source || item.override_type || (item.notes && !item.is_working_day));
                const isWorking = item.is_working_day;
                const dateParts = item.date.split("-").map(Number);
                const cellDate = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
                const dayOfWeekIndex = (cellDate.getDay() + 6) % 7;
                const isWeekend = dayOfWeekIndex >= 5;

                return (
                  <div
                    key={item.date}
                    className={`min-h-28.75 p-2 sm:p-2.5 flex flex-col justify-between transition-colors ${
                      hasLeave
                        ? "bg-indigo-50/40 hover:bg-indigo-50/70"
                        : hasOverride
                        ? "bg-amber-50/40 hover:bg-amber-50/70"
                        : !isWorking
                        ? "bg-rose-50/30 hover:bg-rose-50/50"
                        : "bg-white hover:bg-teal-50/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-bold ${
                          hasLeave
                            ? "bg-indigo-600 text-white"
                            : hasOverride
                            ? "bg-amber-600 text-white"
                            : !isWorking
                            ? "bg-rose-600 text-white"
                            : "bg-navy-internity/10 text-navy-internity"
                        }`}
                      >
                        {dayNum}
                      </span>
                    </div>

                    <div className="flex-1 flex flex-col justify-center gap-1">
                      {/* Leave Info (Sakit / Izin) */}
                      {hasLeave ? (
                        <div className="p-1.5 rounded-md bg-indigo-100/70 border border-indigo-200 text-indigo-900 flex flex-col gap-0.5">
                          <span className="text-[11px] font-bold flex items-center gap-1 text-indigo-700">
                            <UserX size={12} />
                            {item.leave_info?.leave_type === "Sick" ? "Izin Sakit" : "Izin"}
                          </span>
                          <span className="text-[10px] text-indigo-600 line-clamp-2 leading-tight">
                            {item.leave_info?.reason || "Mengajukan Izin"}
                          </span>
                        </div>
                      ) : /* Special Holiday / Branch Override */
                      hasOverride ? (
                        <div className="p-1.5 rounded-md bg-amber-100/70 border border-amber-200 text-amber-900 flex flex-col gap-0.5">
                          <span className="text-[11px] font-bold flex items-center gap-1 text-amber-800">
                            <Palmtree size={12} />
                            {item.override_source ? "Libur Perusahaan" : "Hari Libur"}
                          </span>
                          <span className="text-[10px] text-amber-700 line-clamp-2 leading-tight">
                            {item.notes || "Libur Khusus Cabang"}
                          </span>
                        </div>
                      ) : /* Weekend / Non-Working */
                      !isWorking ? (
                        <div className="py-1 px-1.5 rounded-md bg-rose-100/60 border border-rose-200/70 text-rose-800 text-[11px] font-medium flex items-center gap-1">
                          <AlertCircle size={11} className="shrink-0 text-rose-600" />
                          <span className="truncate">{item.notes || (isWeekend ? "Libur Akhir Pekan" : "Non-Kerja")}</span>
                        </div>
                      ) : (
                        /* Normal Working Shift */
                        <div className="p-1.5 rounded-md bg-teal-50 border border-teal-200/80 text-teal-900 flex flex-col gap-0.5">
                          <span className="text-[11px] font-bold text-teal-800 flex items-center gap-1">
                            <CheckCircle2 size={12} className="text-teal-internity" />
                            {item.work_schedule?.name || "Shift Reguler"}
                          </span>
                          <span className="text-[10px] font-medium text-teal-700 flex items-center gap-1">
                            <Clock size={10} />
                            {item.work_schedule?.work_start_time || "08:00"} - {item.work_schedule?.work_end_time || "17:00"}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* List Mode Table */
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-bold text-navy-internity uppercase tracking-wider">
                <th className="py-3 px-4">Tanggal & Hari</th>
                <th className="py-3 px-4">Status Hari</th>
                <th className="py-3 px-4">Nama Shift / Jadwal</th>
                <th className="py-3 px-4">Jam Kerja</th>
                <th className="py-3 px-4">Keterangan / Alasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 text-xs">
              {data.map((item) => {
                const dayNum = parseInt(item.date.split("-")[2], 10);
                const hasLeave = Boolean(item.leave_info);
                const hasOverride = Boolean(item.override_source || item.override_type || (item.notes && !item.is_working_day));
                const isWorking = item.is_working_day;

                return (
                  <tr key={item.date} className="hover:bg-slate-50/40 transition">
                    <td className="py-3 px-4 font-bold text-navy-internity whitespace-nowrap">
                      {dayNum} {currentMonthName} ({item.day})
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {hasLeave ? (
                        <Badge variant="info">Izin / Sakit</Badge>
                      ) : hasOverride ? (
                        <Badge variant="warning">Libur Perusahaan</Badge>
                      ) : !isWorking ? (
                        <Badge variant="danger">Non-Kerja</Badge>
                      ) : (
                        <Badge variant="success">Hari Kerja</Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 font-semibold text-navy-internity">
                      {hasLeave
                        ? item.leave_info?.leave_type === "Sick"
                          ? "Izin Sakit"
                          : "Izin"
                        : isWorking
                        ? item.work_schedule?.name || "Shift Reguler"
                        : item.notes || "Libur"}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                      {isWorking && item.work_schedule
                        ? `${item.work_schedule.work_start_time} - ${item.work_schedule.work_end_time}`
                        : "-"}
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {hasLeave
                        ? item.leave_info?.reason
                        : item.notes || (isWorking ? "Shift Reguler Cabang" : "Libur Akhir Pekan")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer Legend */}
      <div className="p-3.5 sm:p-4 border-t border-slate-200 bg-slate-50/30 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-teal-500 border border-teal-600" />
            <span>Hari Kerja / Shift Aktif</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-indigo-500 border border-indigo-600" />
            <span>Izin / Sakit</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-500 border border-amber-600" />
            <span>Libur Perusahaan / Override</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-500 border border-rose-600" />
            <span>Libur Akhir Pekan / Non-Kerja</span>
          </div>
        </div>
      </div>
    </div>
  );
}

