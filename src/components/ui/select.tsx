import * as React from "react";
import { cn } from "@/lib/utils";

const Select = React.forwardRef<
  HTMLSelectElement,
  React.ComponentProps<"select">
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-10 md:h-9 w-full rounded-md border border-[#D8DDE2] bg-white px-3 py-1 text-base md:text-sm text-[#171A1D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28B35] disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";

export { Select };
