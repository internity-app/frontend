import React from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DEFAULT_PAGE_SIZE } from "@/constants";

export const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement>
>(({ className, ...props }, ref) => (
  <div className="relative w-full overflow-x-auto rounded-sm border border-border/80 bg-white shadow-xs custom-scrollbar">
    <table
      ref={ref}
      className={cn("w-full caption-bottom text-[11px] sm:text-xs md:text-sm border-collapse", className)}
      {...props}
    />
  </div>
));
Table.displayName = "Table";

export const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn("bg-bg/60 border-b border-border/80 [&_tr]:border-b", className)}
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
    className={cn("[&_tr:last-child]:border-0 divide-y divide-border/40", className)}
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
      "border-b border-border/60 transition-colors duration-150 hover:bg-teal/5 data-[state=selected]:bg-teal/10",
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
      "px-2.5 py-2.5 sm:px-3.5 sm:py-3.5 md:px-4 md:py-4 text-left align-middle text-[11px] sm:text-xs md:text-sm font-bold text-navy uppercase tracking-wider whitespace-nowrap has-[[role=checkbox]]:pr-0",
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
      "px-2.5 py-2.5 sm:px-3.5 sm:py-3.5 md:px-4 md:py-4 align-middle text-[11px] sm:text-xs md:text-sm text-navy has-[[role=checkbox]]:pr-0",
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
    className={cn("mt-4 text-xs sm:text-sm text-text-muted", className)}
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
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-3 py-2.5 sm:px-4 sm:py-3 border-t border-border bg-white rounded-b-sm text-[11px] sm:text-xs md:text-sm">
      <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-text-muted">
        <div>
          Menampilkan <span className="font-bold text-navy">{dataCount}</span> dari <span className="font-bold text-navy">{total}</span> data
        </div>
        
        {onPerPageChange && (
          <div className="flex items-center gap-1.5 border-l border-border pl-3">
            <span>Tampilkan</span>
            <select
              value={per_page}
              onChange={(e) => onPerPageChange(Number(e.target.value))}
              className="h-7 sm:h-8 rounded-sm border border-border bg-white px-2 py-0 text-[11px] sm:text-xs font-semibold text-navy focus:outline-none focus:ring-1 focus:ring-teal cursor-pointer shadow-2xs"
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
        <div className="flex items-center justify-center font-medium text-navy">
          Halaman {current_page} dari {last_page || 1}
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={() => onPageChange(current_page - 1)}
            disabled={current_page <= 1 || isLoading}
            className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-sm border border-border bg-white p-0 text-navy hover:bg-teal/10 hover:border-teal/30 disabled:pointer-events-none disabled:opacity-40 transition-all shadow-2xs cursor-pointer"
            title="Halaman sebelumnya"
          >
            <span className="sr-only">Halaman sebelumnya</span>
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => onPageChange(current_page + 1)}
            disabled={current_page >= last_page || isLoading}
            className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-sm border border-border bg-white p-0 text-navy hover:bg-teal/10 hover:border-teal/30 disabled:pointer-events-none disabled:opacity-40 transition-all shadow-2xs cursor-pointer"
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

export interface TableErrorStateProps {
  errorMessage?: string;
  onRetry?: () => void;
  className?: string;
}

export function TableErrorState({
  errorMessage = "Terjadi kesalahan saat memuat data dari server.",
  onRetry,
  className,
}: TableErrorStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center p-8 text-center rounded-sm border border-dashed border-danger/30 bg-danger/5 my-4",
        className
      )}
    >
      <div className="p-2.5 rounded-sm bg-danger/10 text-danger mb-3">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      </div>
      <h4 className="text-sm font-bold text-navy">Gagal Memuat Data</h4>
      <p className="text-xs text-text-muted mt-1 max-w-md leading-relaxed">{errorMessage}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-navy bg-white border border-border rounded-sm hover:bg-bg transition cursor-pointer shadow-2xs"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 16h5v5" />
          </svg>
          Coba Lagi
        </button>
      )}
    </div>
  );
}
