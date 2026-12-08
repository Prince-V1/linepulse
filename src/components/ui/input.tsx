import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 md:h-9 w-full rounded-md border border-[#D8DDE2] bg-white px-3 py-1 text-base md:text-sm text-[#171A1D] transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#7B8591] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28B35] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
