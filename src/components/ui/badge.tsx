import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default: "border-[#20272D] bg-[#20272D] text-white",
        secondary: "border-[#D8DDE2] bg-[#E8ECEF] text-[#20272D]",
        accent: "border-[#F28B35]/40 bg-[#F28B35]/15 text-[#9B4D0D]",
        success: "border-[#23845B]/30 bg-[#23845B]/12 text-[#196344]",
        warning: "border-[#D69B32]/35 bg-[#D69B32]/15 text-[#8A6112]",
        error: "border-[#D84D4D]/35 bg-[#D84D4D]/12 text-[#A42828]",
        outline: "border-[#D8DDE2] bg-white text-[#424B54]",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
