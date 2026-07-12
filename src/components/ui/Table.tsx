"use client";

import React from "react";
import { RefreshCw, Info } from "lucide-react";

export interface TableColumn {
  header: React.ReactNode;
  key: string;
  className?: string;
  render?: (row: any, index: number) => React.ReactNode;
}

interface TableProps {
  columns: TableColumn[];
  data: any[];
  isLoading?: boolean;
  emptyStateMessage?: string;
  pagination?: {
    current_page: number;
    last_page: number;
    total: number;
    per_page: number;
  };
  onPageChange?: (page: number) => void;
}

export default function Table({
  columns,
  data,
  isLoading = false,
  emptyStateMessage = "Tidak ada data yang tersedia.",
  pagination,
  onPageChange
}: TableProps) {
  return (
    <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
      
      {isLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
          <RefreshCw size={24} className="text-zinc-500 animate-spin" />
        </div>
      )}

      <div className={`overflow-x-auto transition duration-250 ${isLoading ? "blur-[1.5px]" : ""}`}>
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-zinc-50 border-b border-zinc-200 text-[10px] font-bold text-zinc-550 uppercase tracking-wider select-none">
              {columns.map((col, idx) => (
                <th 
                  key={col.key || idx} 
                  className={`px-5 py-3 ${col.className || ""}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {data.length === 0 && !isLoading ? (
              <tr>
                <td colSpan={columns.length} className="py-20 text-center text-zinc-400 italic">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Info size={28} className="text-zinc-300" />
                    <span>{emptyStateMessage}</span>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, rowIdx) => (
                <tr key={row.id || rowIdx} className="hover:bg-zinc-50/40 transition">
                  {columns.map((col, colIdx) => (
                    <td 
                      key={col.key || colIdx} 
                      className={`px-5 py-3.5 text-zinc-650 ${col.className || ""}`}
                    >
                      {col.render 
                        ? col.render(row, rowIdx) 
                        : (row[col.key] !== undefined && row[col.key] !== null ? String(row[col.key]) : "-")
                      }
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && onPageChange && data.length > 0 && (
        <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50 px-5 py-3.5 select-none">
          <span className="text-zinc-500 font-semibold">
            Showing <span className="font-bold text-zinc-800">{data.length}</span> of <span className="font-bold text-zinc-800">{pagination.total}</span> results
          </span>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPageChange(pagination.current_page - 1)}
              disabled={pagination.current_page === 1 || isLoading}
              className="px-3.5 py-1.5 rounded bg-zinc-950 text-white font-bold text-[11px] shadow-sm hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:border-transparent transition duration-200 cursor-pointer disabled:cursor-not-allowed select-none"
            >
              Prev
            </button>
            <span className="font-bold text-zinc-800 px-2 text-[11px]">
              {pagination.current_page} / {pagination.last_page}
            </span>
            <button
              onClick={() => onPageChange(pagination.current_page + 1)}
              disabled={pagination.current_page === pagination.last_page || isLoading}
              className="px-3.5 py-1.5 rounded bg-zinc-950 text-white font-bold text-[11px] shadow-sm hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:border-transparent transition duration-200 cursor-pointer disabled:cursor-not-allowed select-none"
            >
              Next
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
