import React from "react";
import { cn } from "@/lib/utils";

// Table Wrapper
export const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement>
>(({ className, ...props }, ref) => (
  <table
    ref={ref}
    className={cn("w-full caption-bottom text-xs md:text-sm border-collapse", className)}
    {...props}
  />
));
Table.displayName = "Table";

// Table Header
export const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn("bg-zinc-50 border-b border-zinc-200 [&_tr]:border-b", className)}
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
    className={cn("divide-y divide-zinc-200 [&_tr:last-child]:border-0", className)}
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
      "border-b border-zinc-200 transition-colors hover:bg-zinc-50/40 data-[state=selected]:bg-zinc-100",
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
      "h-10 px-5 text-left align-middle text-[10px] md:text-[11px] font-bold text-zinc-500 uppercase tracking-wider select-none [&:has([role=checkbox])]:pr-0",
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
      "p-4 px-5 align-middle text-[11px] md:text-sm text-zinc-600 [&:has([role=checkbox])]:pr-0",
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
    className={cn("mt-4 text-xs md:text-sm text-zinc-500", className)}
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
  isLoading?: boolean;
}

export function TablePagination({
  current_page,
  last_page,
  total,
  per_page,
  dataCount,
  onPageChange,
  isLoading = false
}: TablePaginationProps) {
  return (
    <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50 px-5 py-3.5 select-none">
      <span className="text-zinc-500 font-semibold text-xs md:text-sm">
        Showing <span className="font-bold text-zinc-800">{dataCount}</span> of <span className="font-bold text-zinc-800">{total}</span> results
      </span>
      
      <div className="flex items-center gap-2">
        <button
          onClick={() => onPageChange(current_page - 1)}
          disabled={current_page === 1 || isLoading}
          className="px-3.5 py-1.5 rounded bg-zinc-950 text-white font-bold text-[11px] md:text-xs shadow-sm hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:border-transparent transition duration-200 cursor-pointer disabled:cursor-not-allowed select-none"
        >
          Prev
        </button>
        <span className="font-bold text-zinc-800 px-2 text-[11px] md:text-xs">
          {current_page} / {last_page}
        </span>
        <button
          onClick={() => onPageChange(current_page + 1)}
          disabled={current_page === last_page || isLoading}
          className="px-3.5 py-1.5 rounded bg-zinc-950 text-white font-bold text-[11px] md:text-xs shadow-sm hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:border-transparent transition duration-200 cursor-pointer disabled:cursor-not-allowed select-none"
        >
          Next
        </button>
      </div>
    </div>
  );
}
