import React, { useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { ScheduleDay } from "@/types";
import { CalendarX2, ChevronLeft, ChevronRight, Clock, Sparkles, LayoutGrid, List } from "lucide-react";

interface Props {
  data: ScheduleDay[];
  isLoading: boolean;
  onEdit: (item: ScheduleDay) => void;
  canUpdate: boolean;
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

export function StudentSchedulesCalendar({
  data,
  isLoading,
  onEdit,
  canUpdate,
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
          <span className="text-xs font-semibold text-slate-500">Memuat kalender jadwal siswa...</span>
        </div>
      </div>
    );
  }

  const firstDayStr = data.length > 0 ? data[0].date : null;
  let startDayOfWeekIndex = 0;
  if (firstDayStr) {
    const firstDayObj = new Date(firstDayStr);
    startDayOfWeekIndex = firstDayObj.getDay();
    startDayOfWeekIndex = startDayOfWeekIndex === 0 ? 6 : startDayOfWeekIndex - 1;
  }

  const emptyCellsBefore = Array.from({ length: startDayOfWeekIndex });

  return (
    <div className="bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Calendar Header with Controls */}
      <div className="p-3.5 sm:p-5 border-b border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-teal-internity/10 text-teal-internity shrink-0">
            <Sparkles size={20} />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-navy-internity flex items-center gap-2">
              {currentMonthName} {selectedYear}
            </h3>
            <p className="text-xs text-slate-500">Jadwal kerja harian & override shift siswa</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5">
          {/* View Switcher Toggle (Grid vs List) */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50/60 p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                viewMode === "grid"
                  ? "bg-white text-navy-internity shadow-2xs border border-slate-200/60"
                  : "text-slate-500 hover:text-navy-internity"
              }`}
              title="Tampilan Kalender Grid"
            >
              <LayoutGrid size={14} />
              <span className="hidden sm:inline">Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                viewMode === "list"
                  ? "bg-white text-navy-internity shadow-2xs border border-slate-200/60"
                  : "text-slate-500 hover:text-navy-internity"
              }`}
              title="Tampilan Daftar Agenda"
            >
              <List size={14} />
              <span className="hidden sm:inline">Daftar</span>
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onToday}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg shrink-0"
          >
            Bulan Ini
          </Button>

          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50/50 p-1">
            <button
              type="button"
              onClick={onPrevMonth}
              className="p-1.5 rounded-lg text-navy-internity hover:bg-white transition cursor-pointer"
              title="Bulan Sebelumnya"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="px-2 font-mono text-xs font-bold text-navy-internity">
              {String(selectedMonth).padStart(2, "0")} / {selectedYear}
            </span>
            <button
              type="button"
              onClick={onNextMonth}
              className="p-1.5 rounded-lg text-navy-internity hover:bg-white transition cursor-pointer"
              title="Bulan Selanjutnya"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="bg-white p-8 sm:p-12 flex flex-col items-center justify-center text-center h-80 sm:h-96">
          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-slate-50 text-slate-500 rounded-full flex items-center justify-center mb-4 border border-slate-200">
            <CalendarX2 size={28} />
          </div>
          <h4 className="text-base font-bold text-navy-internity mb-1">Jadwal Tidak Ditemukan</h4>
          <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
            Silakan pilih siswa pada filter di atas untuk melihat kalender jadwal harian.
          </p>
        </div>
      ) : viewMode === "list" ? (
        /* Agenda List View for Mobile & Easy Scanning */
        <div className="p-3 sm:p-4 space-y-2 max-h-[600px] overflow-y-auto">
          {data.map((dayItem) => {
            const dateObj = new Date(dayItem.date);
            const dayNum = dateObj.getDate();
            const dayOfWeekStr = dateObj.toLocaleDateString("id-ID", { weekday: "long" });
            const isHoliday = !dayItem.is_working_day;
            const hasOverride = !!dayItem.override_source;
            const leaveInfo = dayItem.leave_info;

            return (
              <div
                key={dayItem.date}
                onClick={() => canUpdate && !leaveInfo && onEdit(dayItem)}
                className={`p-3 rounded-lg border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  canUpdate && !leaveInfo ? "cursor-pointer hover:border-teal-internity/50 hover:bg-teal-internity/5" : ""
                } ${
                  leaveInfo
                    ? "bg-blue-700/5 border-blue-700/20"
                    : isHoliday
                    ? "bg-red-600/5 border-red-600/20"
                    : hasOverride
                    ? "bg-amber-500/5 border-amber-500/20"
                    : "bg-white border-slate-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex flex-col items-center justify-center font-mono font-bold shrink-0 ${
                      leaveInfo
                        ? "bg-blue-700 text-white"
                        : isHoliday
                        ? "bg-red-600 text-white"
                        : "bg-navy-internity text-white"
                    }`}
                  >
                    <span className="text-xs leading-none">{dayNum}</span>
                    <span className="text-[9px] font-normal uppercase opacity-90">{dayOfWeekStr.slice(0, 3)}</span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500 font-mono">{dayItem.date}</span>
                      <span className="text-xs font-bold text-navy-internity">{dayOfWeekStr}</span>
                    </div>

                    <div className="mt-0.5">
                      {leaveInfo ? (
                        <span className="text-xs font-bold text-blue-700">
                          {leaveInfo.reason || (leaveInfo.leave_type === "Sick" ? "Izin Sakit" : "Izin Permohonan")}
                        </span>
                      ) : isHoliday ? (
                        <span className="text-xs font-bold text-red-600">
                          {dayItem.notes || "Hari Libur / Non-Kerja"}
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-navy-internity">
                          {dayItem.work_schedule?.name || "Shift Reguler"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/40">
                  {!leaveInfo && !isHoliday && dayItem.work_schedule && (
                    <div className="flex items-center gap-1 text-xs font-mono text-slate-500 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200/60">
                      <Clock size={12} className="text-teal-internity" />
                      <span>{dayItem.work_schedule.work_start_time} - {dayItem.work_schedule.work_end_time}</span>
                    </div>
                  )}

                  <div>
                    {leaveInfo ? (
                      <Badge variant="info" className="text-[10px]">
                        {leaveInfo.leave_type === "Sick" ? "Sakit" : "Izin"}
                      </Badge>
                    ) : isHoliday ? (
                      <Badge variant="danger" className="text-[10px]">
                        Libur
                      </Badge>
                    ) : hasOverride ? (
                      <Badge variant="warning" className="text-[10px]">
                        Override Shift
                      </Badge>
                    ) : (
                      <Badge variant="neutral" className="text-[10px]">
                        Reguler
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Calendar 7-Day Grid View with Responsive Scroll / Flex */
        <div className="overflow-x-auto">
          <div className="min-w-[680px] lg:min-w-full">
            {/* Days Header */}
            <div className="grid grid-cols-7 bg-slate-50/60 border-b border-slate-200/80">
              {DAYS_FULL.map((day, idx) => (
                <div
                  key={day}
                  className="py-2.5 text-center text-[11px] lg:text-xs font-bold text-navy-internity uppercase tracking-wider border-r border-slate-200/60 last:border-r-0"
                >
                  <span className="hidden lg:inline">{day}</span>
                  <span className="lg:hidden">{DAYS_SHORT[idx]}</span>
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 bg-white border-l border-slate-200/60">
              {emptyCellsBefore.map((_, i) => (
                <div key={`empty-${i}`} className="min-h-20 sm:min-h-24 lg:min-h-28 bg-slate-50/40 p-1.5 sm:p-2 border-r border-b border-slate-200/60" />
              ))}

              {data.map((dayItem) => {
                const dateObj = new Date(dayItem.date);
                const dayNum = dateObj.getDate();
                const isHoliday = !dayItem.is_working_day;
                const hasOverride = !!dayItem.override_source;
                const leaveInfo = dayItem.leave_info;

                let cellBg = "";
                if (leaveInfo) {
                  cellBg = "bg-blue-700/5 border-blue-700/20";
                } else if (isHoliday) {
                  cellBg = "bg-red-600/5";
                } else if (hasOverride) {
                  cellBg = "bg-amber-500/5";
                }

                return (
                  <div
                    key={dayItem.date}
                    onClick={() => canUpdate && !leaveInfo && onEdit(dayItem)}
                    className={`min-h-20 sm:min-h-24 lg:min-h-28 p-1.5 sm:p-2.5 relative flex flex-col justify-between transition-all duration-150 group border-r border-b border-slate-200/60 ${
                      canUpdate && !leaveInfo ? "cursor-pointer hover:bg-teal-internity/5 hover:shadow-xs" : ""
                    } ${cellBg}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`font-mono text-xs sm:text-sm font-bold w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center ${
                          leaveInfo ? "bg-blue-700 text-white" : isHoliday ? "bg-red-600 text-white" : "bg-slate-50 text-navy-internity"
                        }`}
                      >
                        {dayNum}
                      </span>
                      {leaveInfo ? (
                        <Badge variant="info" className="text-[9px] sm:text-[10px] px-1 py-0 font-bold uppercase">
                          {leaveInfo.leave_type === "Sick" ? "Sakit" : "Izin"}
                        </Badge>
                      ) : hasOverride && (
                        <Badge variant="warning" className="text-[9px] sm:text-[10px] px-1 py-0 font-bold uppercase">
                          Ovr
                        </Badge>
                      )}
                    </div>

                    <div className="flex-1 flex flex-col justify-center gap-0.5 sm:gap-1 my-1">
                      {leaveInfo ? (
                        <span className="text-[10px] sm:text-xs font-bold text-blue-700 leading-tight line-clamp-2" title={leaveInfo.reason}>
                          {leaveInfo.reason || (leaveInfo.leave_type === "Sick" ? "Sakit" : "Izin")}
                        </span>
                      ) : isHoliday ? (
                        <span className="text-[10px] sm:text-xs font-bold text-red-600 leading-tight line-clamp-2">
                          {dayItem.notes || "Libur"}
                        </span>
                      ) : (
                        <>
                          <span className="text-[10px] sm:text-xs font-bold text-navy-internity leading-tight truncate group-hover:text-teal-internity transition-colors">
                            {dayItem.work_schedule?.name || "Shift Reguler"}
                          </span>
                          {dayItem.work_schedule && (
                            <span className="text-[9px] sm:text-[11px] text-slate-500 font-mono flex items-center gap-1">
                              <Clock size={10} className="shrink-0 text-teal-internity hidden sm:inline" />
                              {dayItem.work_schedule.work_start_time} - {dayItem.work_schedule.work_end_time}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}

              {Array.from({
                length: (7 - ((data.length + emptyCellsBefore.length) % 7)) % 7,
              }).map((_, i) => (
                <div key={`empty-end-${i}`} className="min-h-20 sm:min-h-24 lg:min-h-28 bg-slate-50/40 p-1.5 sm:p-2 border-r border-b border-slate-200/60" />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Legend Footer */}
      <div className="p-3.5 bg-slate-50/40 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3.5 text-slate-500 font-medium">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-white border border-slate-200" /> Reguler
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-500/20 border border-amber-500" /> Override Shift
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-blue-700/20 border border-blue-700" /> Izin / Sakit
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-600/20 border border-red-600" /> Libur
          </span>
        </div>
        <span className="text-slate-500 italic text-[11px]">
          Klik pada sel tanggal untuk mengubah shift harian siswa (kecuali hari izin/sakit).
        </span>
      </div>
    </div>
  );
}

