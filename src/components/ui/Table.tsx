import React from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DEFAULT_PAGE_SIZE } from "@/constants";

export const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement>
>(({ className, ...props }, ref) => (
  <div className="relative w-full overflow-hidden rounded-sm border border-slate-200/80 bg-white shadow-xs">
    <div className="overflow-x-auto custom-scrollbar">
      <table
        ref={ref}
        className={cn("w-full caption-bottom text-[11px] sm:text-xs md:text-sm border-collapse", className)}
        {...props}
      />
    </div>
  </div>
));
Table.displayName = "Table";

export const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn(
      "bg-teal-internity/8 border-b border-slate-200/80 [&_tr]:border-b sticky top-0 z-10",
      "[&_tr:first-child_th:first-child]:rounded-tl-sm [&_tr:first-child_th:last-child]:rounded-tr-sm",
      className
    )}
    {...props}
  />
));
TableHeader.displayName = "TableHeader";

export const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("[&_tr:last-child]:border-0 divide-y divide-slate-200/40", className)}
    {...props}
  />
));
TableBody.displayName = "TableBody";

export const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      "border-b border-slate-200/60 transition-colors duration-150 hover:bg-teal-internity/8 data-[state=selected]:bg-teal-internity/15",
      className
    )}
    {...props}
  />
));
TableRow.displayName = "TableRow";

export const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "px-2.5 py-2.5 sm:px-3.5 sm:py-3.5 md:px-4 md:py-4 text-left align-middle text-[11px] sm:text-xs md:text-sm font-bold text-navy-internity uppercase tracking-wider whitespace-nowrap has-[[role=checkbox]]:pr-0",
      className
    )}
    {...props}
  />
));
TableHead.displayName = "TableHead";

export const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      "px-2.5 py-2.5 sm:px-3.5 sm:py-3.5 md:px-4 md:py-4 align-middle text-[11px] sm:text-xs md:text-sm text-navy-internity has-[[role=checkbox]]:pr-0",
      className
    )}
    {...props}
  />
));
TableCell.displayName = "TableCell";

export const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn("mt-4 text-xs sm:text-sm text-slate-500", className)}
    {...props}
  />
));
TableCaption.displayName = "TableCaption";

interface TablePaginationProps {
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
  dataCount: number;
  onPageChange: (page: number) => void;
  onPerPageChange?: (perPage: number) => void;
  isLoading?: boolean;
}

export function TablePagination({
  current_page,
  last_page,
  total,
  per_page,
  dataCount,
  onPageChange,
  onPerPageChange,
  isLoading = false
}: TablePaginationProps) {
  if (total === 0) return null;
  
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-3 py-2.5 sm:px-4 sm:py-3 border-t border-slate-200 bg-white rounded-b-sm text-[11px] sm:text-xs md:text-sm">
      <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-slate-500">
        <div>
          Menampilkan <span className="font-bold text-navy-internity">{dataCount}</span> dari <span className="font-bold text-navy-internity">{total}</span> data
        </div>
        
        {onPerPageChange && (
          <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
            <span>Tampilkan</span>
            <select
              value={per_page}
              onChange={(e) => onPerPageChange(Number(e.target.value))}
              className="h-7 sm:h-8 rounded-sm border border-slate-200 bg-white px-2 py-0 text-[11px] sm:text-xs font-semibold text-navy-internity focus:outline-none focus:ring-1 focus:ring-teal-internity cursor-pointer shadow-2xs"
            >
              <option value={DEFAULT_PAGE_SIZE}>{DEFAULT_PAGE_SIZE}</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>per halaman</span>
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center font-medium text-navy-internity">
          Halaman {current_page} dari {last_page || 1}
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={() => onPageChange(current_page - 1)}
            disabled={current_page <= 1 || isLoading}
            className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-sm border border-slate-200 bg-white p-0 text-navy-internity hover:bg-teal-internity/10 hover:border-teal-internity/30 disabled:pointer-events-none disabled:opacity-40 transition-all shadow-2xs cursor-pointer"
            title="Halaman sebelumnya"
          >
            <span className="sr-only">Halaman sebelumnya</span>
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => onPageChange(current_page + 1)}
            disabled={current_page >= last_page || isLoading}
            className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-sm border border-slate-200 bg-white p-0 text-navy-internity hover:bg-teal-internity/10 hover:border-teal-internity/30 disabled:pointer-events-none disabled:opacity-40 transition-all shadow-2xs cursor-pointer"
            title="Halaman selanjutnya"
          >
            <span className="sr-only">Halaman selanjutnya</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}


