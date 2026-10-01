"use client";

import React from "react";
import { User as UserIcon } from "lucide-react";
import { GuardianStudentDashboardData } from "@/types";

interface GuardianStudentSelectorPillsProps {
  students: GuardianStudentDashboardData[];
  selectedIndex: number;
  onSelected: (index: number) => void;
}

export default function GuardianStudentSelectorPills({
  students,
  selectedIndex,
  onSelected,
}: GuardianStudentSelectorPillsProps) {
  if (!students || students.length <= 1) return null;

  return (
    <div className="space-y-1.5 pb-2">
      <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
        Pilih Anak yang Dipantau ({students.length} Anak Terhubung)
      </label>
      <div className="flex flex-wrap items-center gap-2">
        {students.map((student, idx) => {
          const isSelected = idx === selectedIndex;
          const name = student.student_name || `Anak ${idx + 1}`;

          return (
            <button
              key={name + idx}
              type="button"
              onClick={() => onSelected(idx)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                isSelected
                  ? "bg-teal-internity text-white shadow-xs border border-teal-internity"
                  : "bg-white text-navy-internity hover:bg-slate-50 border border-slate-200"
              }`}
            >
              <UserIcon className={`h-3.5 w-3.5 ${isSelected ? "text-white" : "text-teal-internity"}`} />
              <span>{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
