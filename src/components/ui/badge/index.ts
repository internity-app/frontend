import type { VariantProps } from "class-variance-authority"
import { cva } from "class-variance-authority"

export { default as Badge } from "./Badge.vue"

export const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 text-xs font-semibold w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive transition-[color,box-shadow] overflow-hidden",
  {
    variants: {
      variant: {
        default: "border-transparent bg-navy-internity/10 text-navy-internity",
        secondary: "border-transparent bg-slate-100 text-slate-600",
        destructive: "border-transparent bg-red-100 text-red-700 focus-visible:ring-destructive/20",
        outline: "text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        navy: "border-transparent bg-navy-internity text-white",
        navyOutline: "text-navy-internity border-navy-internity",
        teal: "border-transparent bg-teal-internity/10 text-teal-dark-internity",
        tealOutline: "text-teal-internity border-teal-internity",
        success: "border-transparent bg-green-100 text-green-700",
        warning: "border-transparent bg-amber-100 text-amber-700",
        neutralSoft: "border-transparent bg-slate-100 text-slate-700",
        tealSoft: "border-transparent bg-teal-soft-internity text-teal-dark-hover-internity",
        successSoft: "border-transparent bg-green-100 text-green-800",
        warningSoft: "border-transparent bg-amber-100 text-amber-800",
        destructiveSoft: "border-transparent bg-red-100 text-red-800",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
)
export type BadgeVariants = VariantProps<typeof badgeVariants>
