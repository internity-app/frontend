import React from "react";
import Badge from "@/components/ui/Badge";
import { ScheduleDay } from "@/types";
import { CalendarX2 } from "lucide-react";

interface Props {
  data: ScheduleDay[];
  isLoading: boolean;
  onEdit: (item: ScheduleDay) => void;
  canUpdate: boolean;
}

export function StudentSchedulesCalendar({ data, isLoading, onEdit, canUpdate }: Props) {
  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8 bg-white border border-border rounded-lg shadow-sm h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal"></div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-white border border-border rounded-lg p-10 flex flex-col items-center justify-center text-center shadow-sm h-96">
        <div className="bg-bg p-4 rounded-full mb-4">
          <CalendarX2 className="text-text-muted" size={32} />
        </div>
        <p className="text-navy font-bold mb-1">Jadwal tidak tersedia</p>
        <p className="text-sm text-text-muted">
          Pilih siswa, bulan, dan tahun untuk melihat jadwal bulanan.
        </p>
      </div>
    );
  }

  // Days of week header
  const daysOfWeek = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
  
  const firstDayStr = data[0].date;
  const firstDayObj = new Date(firstDayStr);
  let startDayOfWeekIndex = firstDayObj.getDay(); // 0 is Sunday
  startDayOfWeekIndex = startDayOfWeekIndex === 0 ? 6 : startDayOfWeekIndex - 1;

  const emptyCellsBefore = Array.from({ length: startDayOfWeekIndex });

  return (
    <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
      <div className="grid grid-cols-7 bg-bg border-b border-border">
        {daysOfWeek.map((day) => (
          <div key={day} className="py-3 text-center text-xs font-bold text-navy uppercase tracking-wider border-r border-border last:border-r-0">
            {day}
          </div>
        ))}
      </div>
      
      <div className="grid grid-cols-7 bg-white">
        {emptyCellsBefore.map((_, i) => (
          <div key={`empty-${i}`} className="min-h-[100px] border-r border-b border-border bg-gray-50/50"></div>
        ))}
        
        {data.map((dayItem) => {
          const dateObj = new Date(dayItem.date);
          const dayNum = dateObj.getDate();
          
          const isHoliday = !dayItem.is_working_day;
          const hasOverride = !!dayItem.override_source;
          
          return (
            <div 
              key={dayItem.date} 
              className={`min-h-[100px] border-r border-b border-border relative p-2 transition-colors
                ${canUpdate ? "cursor-pointer hover:bg-teal/5" : ""} 
                ${isHoliday ? "bg-danger/5" : ""}
                ${hasOverride && !isHoliday ? "bg-amber/5" : ""}
              `}
              onClick={() => canUpdate && onEdit(dayItem)}
              title={canUpdate ? "Klik untuk merubah shift (override)" : undefined}
            >
              <div className="flex justify-between items-start mb-2">
                <span className={`font-mono text-sm font-bold ${isHoliday ? "text-danger" : "text-navy"}`}>
                  {dayNum}
                </span>
                {hasOverride && (
                  <Badge variant="warning" className="text-[9px] px-1.5 py-0.5">Ovr</Badge>
                )}
              </div>
              
              <div className="flex flex-col gap-1">
                {isHoliday ? (
                  <span className="text-[10px] font-semibold text-danger leading-tight">
                    {dayItem.notes || "Libur"}
                  </span>
                ) : (
                  <>
                    <span className="text-[10px] font-bold text-teal leading-tight truncate">
                      {dayItem.work_schedule?.name || "Shift Reguler"}
                    </span>
                    <span className="text-[10px] text-text-muted font-mono leading-tight">
                      {dayItem.work_schedule?.check_in_start} - {dayItem.work_schedule?.check_out_end}
                    </span>
                  </>
                )}
              </div>
            </div>
          );
        })}
        
        {/* Fill the remaining cells to complete the grid if needed */}
        {Array.from({ length: (7 - ((data.length + emptyCellsBefore.length) % 7)) % 7 }).map((_, i) => (
          <div key={`empty-end-${i}`} className="min-h-[100px] border-r border-b border-border bg-gray-50/50"></div>
        ))}
      </div>
    </div>
  );
}
