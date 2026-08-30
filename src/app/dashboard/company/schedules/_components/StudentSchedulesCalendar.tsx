import React from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { ScheduleDay } from "@/types";
import { CalendarX2, ChevronLeft, ChevronRight, Clock, Sparkles } from "lucide-react";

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
  const currentMonthName = MONTH_NAMES[selectedMonth - 1] || "";

  if (isLoading) {
    return (
      <div className="bg-white border border-border/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-border flex items-center justify-between">
          <div className="h-7 w-48 bg-bg animate-pulse rounded-md" />
          <div className="h-8 w-32 bg-bg animate-pulse rounded-md" />
        </div>
        <div className="flex flex-col items-center justify-center h-96 gap-3">
          <div className="animate-spin rounded-full h-9 w-9 border-3 border-teal border-t-transparent" />
          <span className="text-xs font-semibold text-text-muted">Memuat kalender jadwal siswa...</span>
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
    <div className="bg-white rounded-2xl border border-border/80 shadow-xs overflow-hidden">
      {/* Calendar Header with Controls */}
      <div className="p-4 sm:p-5 border-b border-border bg-white flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-teal/10 text-teal">
            <Sparkles size={20} />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-navy flex items-center gap-2">
              {currentMonthName} {selectedYear}
            </h3>
            <p className="text-xs text-text-muted">Jadwal kerja harian & override shift siswa</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onToday}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg shrink-0"
          >
            Bulan Ini
          </Button>

          <div className="flex items-center rounded-xl border border-border bg-bg/50 p-1">
            <button
              type="button"
              onClick={onPrevMonth}
              className="p-1.5 rounded-lg text-navy hover:bg-white transition cursor-pointer"
              title="Bulan Sebelumnya"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="px-2 font-mono text-xs font-bold text-navy">
              {String(selectedMonth).padStart(2, "0")} / {selectedYear}
            </span>
            <button
              type="button"
              onClick={onNextMonth}
              className="p-1.5 rounded-lg text-navy hover:bg-white transition cursor-pointer"
              title="Bulan Selanjutnya"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="bg-white p-12 flex flex-col items-center justify-center text-center h-96">
          <div className="w-16 h-16 bg-bg text-text-muted rounded-full flex items-center justify-center mb-4 border border-border">
            <CalendarX2 size={32} />
          </div>
          <h4 className="text-base font-bold text-navy mb-1">Jadwal Tidak Ditemukan</h4>
          <p className="text-xs text-text-muted max-w-sm leading-relaxed">
            Silakan pilih siswa pada filter di atas untuk melihat kalender jadwal harian.
          </p>
        </div>
      ) : (
        <>
          {/* Days Header */}
          <div className="grid grid-cols-7 bg-bg/60 border-b border-border/80">
            {DAYS_FULL.map((day, idx) => (
              <div
                key={day}
                className="py-3 text-center text-[11px] sm:text-xs font-bold text-navy uppercase tracking-wider border-r border-border/60 last:border-r-0"
              >
                <span className="hidden sm:inline">{day}</span>
                <span className="sm:hidden">{DAYS_SHORT[idx]}</span>
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 bg-white divide-x divide-y divide-border/60">
            {emptyCellsBefore.map((_, i) => (
              <div key={`empty-${i}`} className="min-h-24 sm:min-h-28 bg-bg/40 p-2" />
            ))}

            {data.map((dayItem) => {
              const dateObj = new Date(dayItem.date);
              const dayNum = dateObj.getDate();
              const isHoliday = !dayItem.is_working_day;
              const hasOverride = !!dayItem.override_source;
              const leaveInfo = dayItem.leave_info;

              let cellBg = "";
              if (leaveInfo) {
                cellBg = "bg-blue/5 border-blue/20";
              } else if (isHoliday) {
                cellBg = "bg-danger/5";
              } else if (hasOverride) {
                cellBg = "bg-amber/5";
              }

              return (
                <div
                  key={dayItem.date}
                  onClick={() => canUpdate && !leaveInfo && onEdit(dayItem)}
                  className={`min-h-24 sm:min-h-28 p-2 sm:p-2.5 relative flex flex-col justify-between transition-all duration-150 group ${
                    canUpdate && !leaveInfo ? "cursor-pointer hover:bg-teal/5 hover:shadow-xs" : ""
                  } ${cellBg}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`font-mono text-xs sm:text-sm font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                        leaveInfo ? "bg-blue text-white" : isHoliday ? "bg-danger text-white" : "bg-bg text-navy"
                      }`}
                    >
                      {dayNum}
                    </span>
                    {leaveInfo ? (
                      <Badge variant="info" className="text-[10px] px-1 py-0 font-bold uppercase">
                        {leaveInfo.leave_type === "Sick" ? "Sakit" : "Izin"}
                      </Badge>
                    ) : hasOverride && (
                      <Badge variant="warning" className="text-[10px] px-1 py-0 font-bold uppercase">
                        Ovr
                      </Badge>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col justify-center gap-1 my-1">
                    {leaveInfo ? (
                      <span className="text-[11px] sm:text-xs font-bold text-blue leading-tight line-clamp-2" title={leaveInfo.reason}>
                        {leaveInfo.reason || (leaveInfo.leave_type === "Sick" ? "Sakit" : "Izin")}
                      </span>
                    ) : isHoliday ? (
                      <span className="text-[11px] sm:text-xs font-bold text-danger leading-tight line-clamp-2">
                        {dayItem.notes || "Libur"}
                      </span>
                    ) : (
                      <>
                        <span className="text-[11px] sm:text-xs font-bold text-navy leading-tight truncate group-hover:text-teal transition-colors">
                          {dayItem.work_schedule?.name || "Shift Reguler"}
                        </span>
                        {dayItem.work_schedule && (
                          <span className="text-[10px] sm:text-[11px] text-text-muted font-mono flex items-center gap-1">
                            <Clock size={10} className="shrink-0 text-teal" />
                            {dayItem.work_schedule.check_in_start} - {dayItem.work_schedule.check_out_end}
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
              <div key={`empty-end-${i}`} className="min-h-24 sm:min-h-28 bg-bg/40 p-2" />
            ))}
          </div>

          {/* Legend Footer */}
          <div className="p-3.5 bg-bg/40 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-4 text-text-muted font-medium">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-white border border-border" /> Reguler
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-amber/20 border border-amber" /> Override Shift
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-blue/20 border border-blue" /> Izin / Sakit
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-danger/20 border border-danger" /> Libur
              </span>
            </div>
            <span className="text-text-muted italic text-[11px]">
              Klik pada sel tanggal untuk mengubah shift harian siswa (kecuali hari izin/sakit).
            </span>
          </div>
        </>
      )}
    </div>
  );
}
