import type { VariantProps } from "class-variance-authority"
import { cva } from "class-variance-authority"

export { default as Button } from "./Button.vue"

export const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-1.5 md:gap-2 whitespace-nowrap rounded-md text-xs md:text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline: "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
        navy: "bg-navy-internity text-white hover:bg-navy-hover-internity focus-visible:ring-navy-internity/50",
        navyOutline: "border border-navy-internity bg-white font-semibold text-navy-internity hover:bg-navy-internity/10 focus-visible:ring-navy-internity/30",
        teal: "bg-teal-internity text-white hover:bg-teal-hover-internity focus-visible:ring-teal-internity/50",
        tealOutline: "border border-teal-internity bg-white font-semibold text-teal-internity hover:bg-teal-internity/10 focus-visible:ring-teal-internity/30",
        gradientTeal: "relative isolate overflow-hidden bg-linear-to-r from-teal-internity to-emerald-600 text-white shadow-sm duration-300 ease-out before:absolute before:inset-0 before:-z-10 before:bg-linear-to-r before:from-teal-dark-internity before:to-emerald-700 before:opacity-0 before:transition-opacity before:duration-300 hover:shadow-md hover:before:opacity-100 active:scale-98 focus-visible:ring-teal-internity/50",
        gradientNavy: "relative isolate overflow-hidden bg-linear-to-r from-navy-internity to-indigo-900 text-white shadow-sm duration-300 ease-out before:absolute before:inset-0 before:-z-10 before:bg-linear-to-r before:from-navy-dark-internity before:to-indigo-950 before:opacity-0 before:transition-opacity before:duration-300 hover:shadow-md hover:before:opacity-100 active:scale-98 focus-visible:ring-navy-internity/50",
        success: "bg-green-500 text-white hover:bg-green-600 focus-visible:ring-green-500/50",
        ghostInverse: "text-white/60 hover:bg-white/10 hover:text-white",
      },
      /** Ukuran dasar untuk mobile; `md:` menaikkannya ke ukuran desktop. */
      size: {
        "default": "h-8 px-3 py-1.5 md:h-9 md:px-4 md:py-2 has-[>svg]:px-3",
        "xs": "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        "sm": "h-7 rounded-md gap-1.5 px-2.5 md:h-8 md:px-3 has-[>svg]:px-2.5",
        "lg": "h-9 rounded-md px-4 md:h-10 md:px-6 has-[>svg]:px-4",
        "icon": "size-8 md:size-9",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 md:size-8",
        "icon-lg": "size-9 md:size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)
export type ButtonVariants = VariantProps<typeof buttonVariants>
