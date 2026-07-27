import React from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Table Wrapper
export const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement>
>(({ className, ...props }, ref) => (
  <div className="relative w-full overflow-auto">
    <table
      ref={ref}
      className={cn("w-full caption-bottom text-sm", className)}
      {...props}
    />
  </div>
));
Table.displayName = "Table";

// Table Header
export const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn("[&_tr]:border-b", className)}
    {...props}
  />
));
TableHeader.displayName = "TableHeader";

// Table Body
export const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("[&_tr:last-child]:border-0", className)}
    {...props}
  />
));
TableBody.displayName = "TableBody";

// Table Row
export const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      "border-b border-zinc-100 transition-colors hover:bg-zinc-50/50 data-[state=selected]:bg-zinc-50",
      className
    )}
    {...props}
  />
));
TableRow.displayName = "TableRow";

// Table Head (Th)
export const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "h-10 px-4 text-left align-middle text-xs font-semibold text-zinc-500 uppercase tracking-wider [&:has([role=checkbox])]:pr-0",
      className
    )}
    {...props}
  />
));
TableHead.displayName = "TableHead";

// Table Cell (Td)
export const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      "p-4 align-middle text-sm text-zinc-700 [&:has([role=checkbox])]:pr-0",
      className
    )}
    {...props}
  />
));
TableCell.displayName = "TableCell";

// Table Caption
export const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn("mt-4 text-sm text-zinc-500", className)}
    {...props}
  />
));
TableCaption.displayName = "TableCaption";

// Reusable Table Pagination Footer Component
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
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-zinc-100 bg-white">
      <div className="flex items-center gap-4 text-xs md:text-sm text-zinc-500">
        <div>
          Menampilkan <span className="font-medium text-zinc-900">{dataCount}</span> dari <span className="font-medium text-zinc-900">{total}</span> data
        </div>
        
        {onPerPageChange && (
          <div className="flex items-center gap-1.5 border-l border-zinc-200 pl-3">
            <span>Tampilkan</span>
            <select
              value={per_page}
              onChange={(e) => onPerPageChange(Number(e.target.value))}
              className="h-8 rounded-md border border-zinc-200 bg-white px-2 py-0 text-xs font-medium text-zinc-900 focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>per halaman</span>
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-2">
        <div className="flex items-center justify-center text-xs md:text-sm font-medium text-zinc-900">
          Halaman {current_page} dari {last_page || 1}
        </div>
        <div className="flex items-center space-x-1.5">
          <button
            onClick={() => onPageChange(current_page - 1)}
            disabled={current_page <= 1 || isLoading}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-transparent p-0 text-zinc-900 hover:bg-zinc-50 disabled:pointer-events-none disabled:opacity-50 transition-colors cursor-pointer"
          >
            <span className="sr-only">Halaman sebelumnya</span>
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => onPageChange(current_page + 1)}
            disabled={current_page >= last_page || isLoading}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-transparent p-0 text-zinc-900 hover:bg-zinc-50 disabled:pointer-events-none disabled:opacity-50 transition-colors cursor-pointer"
          >
            <span className="sr-only">Halaman selanjutnya</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
